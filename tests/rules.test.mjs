// Pruebas de firestore.rules contra el emulador.
// Ejecutar con:  npm run test:rules
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { after, before, beforeEach, describe, test } from 'node:test'

const ADMIN = 'diego.vilches@mayor.cl'
let env

const ago = (min) => Timestamp.fromMillis(Date.now() - min * 60_000)

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-pomodoro',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  })
})
after(() => env?.cleanup())
beforeEach(() => env.clearFirestore())

const alice = () => env.authenticatedContext('alice', { email: 'alice@test.com', email_verified: true }).firestore()
const bob = () => env.authenticatedContext('bob', { email: 'bob@test.com', email_verified: true }).firestore()
const carol = () => env.authenticatedContext('carol', { email: 'carol@test.com', email_verified: true }).firestore()
const admin = () => env.authenticatedContext('admin', { email: ADMIN, email_verified: true }).firestore()
const fakeAdmin = () => env.authenticatedContext('fake', { email: ADMIN, email_verified: false }).firestore()

async function seed(fn) {
  await env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()))
}

async function seedUser(uid, extra = {}) {
  await seed((db) =>
    setDoc(doc(db, 'users', uid), {
      email: `${uid}@test.com`,
      displayName: uid,
      photoURL: null,
      totalMinutes: 0,
      spentMinutes: 0,
      lastSessionId: null,
      lastSessionEnd: ago(60),
      lastRedemptionId: null,
      createdAt: ago(120),
      ...extra,
    }),
  )
}

function sessionBatch(db, uid, sid, minutes, userMinutes = minutes) {
  const b = writeBatch(db)
  b.set(doc(db, 'users', uid, 'sessions', sid), { minutes, createdAt: serverTimestamp(), label: 'Mate' })
  b.update(doc(db, 'users', uid), { totalMinutes: increment(userMinutes), lastSessionId: sid, lastSessionEnd: serverTimestamp() })
  return b
}

function redeemBatch(db, uid, vid, cost) {
  const b = writeBatch(db)
  b.update(doc(db, 'vouchers', vid), { status: 'redeemed', redeemedAt: serverTimestamp() })
  b.update(doc(db, 'users', uid), { spentMinutes: increment(cost), lastRedemptionId: vid })
  return b
}

async function seedVoucher(vid, data = {}) {
  await seed((db) =>
    setDoc(doc(db, 'vouchers', vid), {
      title: 'Helado',
      description: '',
      cost: 60,
      icon: 'gift',
      userId: 'alice',
      userName: 'alice',
      userUsername: 'alice',
      fromId: 'bob',
      fromName: 'bob',
      fromUsername: 'bob',
      status: 'available',
      createdAt: ago(10),
      redeemedAt: null,
      deliveredAt: null,
      ...data,
    }),
  )
}

async function seedProfile(uid, username = uid) {
  await seed(async (db) => {
    await setDoc(doc(db, 'usernames', username), { uid })
    await setDoc(doc(db, 'profiles', uid), { username, displayName: uid })
  })
}

async function seedFriends(a, b, status = 'accepted') {
  const users = [a, b].sort()
  await seed((db) =>
    setDoc(doc(db, 'friendships', users.join('_')), {
      users, requester: a, recipient: b, status, createdAt: ago(5), acceptedAt: status === 'accepted' ? ago(4) : null,
    }),
  )
}

function giftData(from, to, cost, extra = {}) {
  return {
    title: 'Pizza', description: '', cost, icon: 'gift',
    userId: to, userName: to, userUsername: to,
    fromId: from, fromName: from, fromUsername: from,
    status: 'available', createdAt: serverTimestamp(), redeemedAt: null, deliveredAt: null,
    ...extra,
  }
}

function setUsernameBatch(db, uid, username, oldUsername) {
  const b = writeBatch(db)
  b.set(doc(db, 'usernames', username), { uid })
  b.set(doc(db, 'profiles', uid), { username, displayName: uid })
  if (oldUsername) b.delete(doc(db, 'usernames', oldUsername))
  return b
}

describe('perfil', () => {
  test('crea su perfil con saldo 0', async () => {
    await assertSucceeds(
      setDoc(doc(alice(), 'users', 'alice'), {
        email: 'alice@test.com', displayName: 'Alice', photoURL: null, totalMinutes: 0, spentMinutes: 0,
        lastSessionId: null, lastSessionEnd: serverTimestamp(), lastRedemptionId: null, createdAt: serverTimestamp(),
      }),
    )
  })
  test('no puede crear su perfil con saldo inicial', async () => {
    await assertFails(
      setDoc(doc(alice(), 'users', 'alice'), {
        email: 'alice@test.com', displayName: 'Alice', photoURL: null, totalMinutes: 500, spentMinutes: 0,
        lastSessionId: null, lastSessionEnd: serverTimestamp(), lastRedemptionId: null, createdAt: serverTimestamp(),
      }),
    )
  })
  test('no puede subirse los minutos directamente', async () => {
    await seedUser('alice')
    await assertFails(updateDoc(doc(alice(), 'users', 'alice'), { totalMinutes: 999 }))
  })
  test('puede cambiar nombre y ajustes', async () => {
    await seedUser('alice')
    await assertSucceeds(updateDoc(doc(alice(), 'users', 'alice'), { displayName: 'Ali', settings: { focusMin: 30 } }))
  })
  test('no puede leer el perfil de otro', async () => {
    await seedUser('alice')
    await assertFails(getDoc(doc(bob(), 'users', 'alice')))
  })
  test('admin lee y ajusta cualquier perfil', async () => {
    await seedUser('alice')
    await assertSucceeds(getDoc(doc(admin(), 'users', 'alice')))
    await assertSucceeds(updateDoc(doc(admin(), 'users', 'alice'), { totalMinutes: increment(30) }))
  })
  test('admin sin correo verificado no es admin', async () => {
    await seedUser('alice')
    await assertFails(getDoc(doc(fakeAdmin(), 'users', 'alice')))
  })
})

describe('sesiones', () => {
  test('registra una sesión de 25 min tras 60 min de la anterior', async () => {
    await seedUser('alice')
    await assertSucceeds(sessionBatch(alice(), 'alice', 's1', 25).commit())
  })
  test('no puede registrar más minutos que el tiempo transcurrido', async () => {
    await seedUser('alice', { lastSessionEnd: ago(10) })
    await assertFails(sessionBatch(alice(), 'alice', 's1', 25).commit())
  })
  test('el saldo debe subir exactamente lo mismo que la sesión', async () => {
    await seedUser('alice')
    await assertFails(sessionBatch(alice(), 'alice', 's1', 25, 50).commit())
  })
  test('no puede crear la sesión sin actualizar el perfil', async () => {
    await seedUser('alice')
    await assertFails(setDoc(doc(alice(), 'users', 'alice', 'sessions', 's1'), { minutes: 25, createdAt: serverTimestamp() }))
  })
  test('no puede reutilizar un id de sesión existente', async () => {
    await seedUser('alice', { lastSessionId: 's1' })
    await seed((db) => setDoc(doc(db, 'users', 'alice', 'sessions', 's1'), { minutes: 25, createdAt: ago(70) }))
    const db = alice()
    await assertFails(updateDoc(doc(db, 'users', 'alice'), { totalMinutes: increment(25), lastSessionId: 's1', lastSessionEnd: serverTimestamp() }))
  })
  test('sesiones mayores a 180 min se rechazan', async () => {
    await seedUser('alice', { lastSessionEnd: ago(500) })
    await assertFails(sessionBatch(alice(), 'alice', 's1', 200).commit())
  })
  test('no puede registrar sesiones en otro usuario', async () => {
    await seedUser('alice')
    await assertFails(sessionBatch(bob(), 'alice', 's1', 25).commit())
  })
  test('dos sesiones seguidas: la segunda falla si no pasó el tiempo', async () => {
    await seedUser('alice')
    await assertSucceeds(sessionBatch(alice(), 'alice', 's1', 25).commit())
    await assertFails(sessionBatch(alice(), 'alice', 's2', 25).commit())
  })
})

describe('perfil público y @usuario', () => {
  test('reserva un @usuario libre', async () => {
    await assertSucceeds(setUsernameBatch(alice(), 'alice', 'ali_ce').commit())
  })
  test('no puede tomar un @usuario ya usado', async () => {
    await seedProfile('bob', 'tomado')
    await assertFails(setUsernameBatch(alice(), 'alice', 'tomado').commit())
  })
  test('formato de @usuario inválido', async () => {
    await assertFails(setUsernameBatch(alice(), 'alice', 'Con Espacios').commit())
  })
  test('cambia de @usuario liberando el anterior', async () => {
    await seedProfile('alice', 'viejo')
    await assertSucceeds(setUsernameBatch(alice(), 'alice', 'nuevo', 'viejo').commit())
  })
  test('no puede liberar el @usuario de otro', async () => {
    await seedProfile('bob', 'bobby')
    await assertFails(deleteDoc(doc(alice(), 'usernames', 'bobby')))
  })
  test('actualiza avatar y actividad', async () => {
    await seedProfile('alice')
    await assertSucceeds(updateDoc(doc(alice(), 'profiles', 'alice'), {
      avatar: 'fox',
      avatarBg: 'sky',
      activity: { state: 'focus', endAt: Timestamp.fromMillis(Date.now() + 25 * 60_000), updatedAt: serverTimestamp(), task: 'Mate' },
    }))
    await assertFails(updateDoc(doc(alice(), 'profiles', 'alice'), { activity: { state: 'hackeando', endAt: null, updatedAt: serverTimestamp() } }))
    await assertFails(updateDoc(doc(bob(), 'profiles', 'alice'), { avatar: 'frog' }))
  })
  test('cambiar solo el nombre no exige reescribir la actividad', async () => {
    await seedProfile('alice')
    await seed((db) => updateDoc(doc(db, 'profiles', 'alice'), { activity: { state: 'idle', endAt: null, updatedAt: ago(5), task: null } }))
    await assertSucceeds(updateDoc(doc(alice(), 'profiles', 'alice'), { displayName: 'Alicia' }))
  })
  test('busca por @usuario pero no puede listar', async () => {
    await seedProfile('bob', 'bobby')
    await assertSucceeds(getDoc(doc(alice(), 'usernames', 'bobby')))
    await assertSucceeds(getDoc(doc(alice(), 'profiles', 'bob')))
    await assertFails(getDocs(collection(alice(), 'profiles')))
    await assertFails(getDocs(collection(alice(), 'usernames')))
  })
})

describe('amistades', () => {
  const request = (db, from, to) => {
    const users = [from, to].sort()
    return setDoc(doc(db, 'friendships', users.join('_')), {
      users, requester: from, recipient: to, status: 'pending', createdAt: serverTimestamp(), acceptedAt: null,
    })
  }
  test('envía solicitud a un usuario con perfil', async () => {
    await seedProfile('bob')
    await assertSucceeds(request(alice(), 'alice', 'bob'))
  })
  test('no puede crear solicitud ya aceptada ni en nombre de otro', async () => {
    await seedProfile('bob')
    const users = ['alice', 'bob']
    await assertFails(setDoc(doc(alice(), 'friendships', 'alice_bob'), {
      users, requester: 'alice', recipient: 'bob', status: 'accepted', createdAt: serverTimestamp(), acceptedAt: null,
    }))
    await seedProfile('alice')
    await assertFails(request(alice(), 'bob', 'alice'))
  })
  test('id de documento debe ser el par ordenado', async () => {
    await seedProfile('bob')
    await assertFails(setDoc(doc(alice(), 'friendships', 'bob_alice'), {
      users: ['alice', 'bob'], requester: 'alice', recipient: 'bob', status: 'pending', createdAt: serverTimestamp(), acceptedAt: null,
    }))
  })
  test('solo quien recibe puede aceptar', async () => {
    await seedFriends('alice', 'bob', 'pending')
    await assertFails(updateDoc(doc(alice(), 'friendships', 'alice_bob'), { status: 'accepted', acceptedAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(doc(bob(), 'friendships', 'alice_bob'), { status: 'accepted', acceptedAt: serverTimestamp() }))
  })
  test('cualquiera de los dos puede eliminar; un tercero no', async () => {
    await seedFriends('alice', 'bob')
    await assertFails(deleteDoc(doc(carol(), 'friendships', 'alice_bob')))
    await assertSucceeds(deleteDoc(doc(alice(), 'friendships', 'alice_bob')))
  })
  test('lista sus amistades con array-contains', async () => {
    await seedFriends('alice', 'bob')
    await assertSucceeds(getDocs(query(collection(alice(), 'friendships'), where('users', 'array-contains', 'alice'))))
    await assertFails(getDocs(collection(alice(), 'friendships')))
  })
})

describe('ranking y estados', () => {
  test('un amigo puede leer mis sesiones; un desconocido no', async () => {
    await seedUser('alice')
    await seed((db) => setDoc(doc(db, 'users', 'alice', 'sessions', 's1'), { minutes: 25, createdAt: ago(30) }))
    await seedFriends('alice', 'bob')
    const q = (db) => getDocs(query(collection(db, 'users', 'alice', 'sessions'), where('createdAt', '>=', ago(600))))
    await assertSucceeds(q(bob()))
    await assertFails(q(carol()))
  })
  test('una solicitud pendiente no da acceso a las sesiones', async () => {
    await seedUser('alice')
    await seedFriends('alice', 'bob', 'pending')
    await assertFails(getDocs(collection(bob(), 'users', 'alice', 'sessions')))
  })
  test('estado breve: hasta 80 caracteres', async () => {
    await seedProfile('alice')
    await assertSucceeds(updateDoc(doc(alice(), 'profiles', 'alice'), { status: 'Preparando la PSU 📚' }))
    await assertFails(updateDoc(doc(alice(), 'profiles', 'alice'), { status: 'x'.repeat(81) }))
    await assertFails(updateDoc(doc(alice(), 'profiles', 'alice'), { status: 42 }))
  })
})

describe('chat', () => {
  const sendBatch = (db, from, text = 'hola') => {
    const b = writeBatch(db)
    b.set(doc(db, 'chats', 'alice_bob', 'messages', `m${Math.random()}`), { from, text, createdAt: serverTimestamp() })
    b.set(doc(db, 'chats', 'alice_bob'), {
      lastMessageAt: serverTimestamp(), lastFrom: from, lastText: text.slice(0, 120), readAt: { [from]: serverTimestamp() },
    }, { merge: true })
    return b
  }
  test('amigos se escriben y leen', async () => {
    await seedFriends('alice', 'bob')
    await assertSucceeds(sendBatch(alice(), 'alice').commit())
    await assertSucceeds(sendBatch(bob(), 'bob', '¡hola!').commit())
    await assertSucceeds(getDocs(query(collection(bob(), 'chats', 'alice_bob', 'messages'), orderBy('createdAt', 'desc'), limit(50))))
    await assertSucceeds(getDoc(doc(alice(), 'chats', 'alice_bob')))
  })
  test('sin amistad aceptada no hay chat', async () => {
    await seedFriends('alice', 'bob', 'pending')
    await assertFails(sendBatch(alice(), 'alice').commit())
    await assertFails(getDocs(collection(alice(), 'chats', 'alice_bob', 'messages')))
  })
  test('un tercero no puede leer ni escribir', async () => {
    await seedFriends('alice', 'bob')
    await assertFails(getDocs(collection(carol(), 'chats', 'alice_bob', 'messages')))
    await assertFails(setDoc(doc(carol(), 'chats', 'alice_bob', 'messages', 'x'), { from: 'carol', text: 'hey', createdAt: serverTimestamp() }))
  })
  test('no puede escribir en nombre del otro ni mensajes vacíos o enormes', async () => {
    await seedFriends('alice', 'bob')
    const msg = (db, from, text) => setDoc(doc(db, 'chats', 'alice_bob', 'messages', `m${Math.random()}`), { from, text, createdAt: serverTimestamp() })
    await assertFails(msg(alice(), 'bob', 'suplantación'))
    await assertFails(msg(alice(), 'alice', ''))
    await assertFails(msg(alice(), 'alice', 'x'.repeat(1001)))
  })
  test('marcar leído solo toca su propia marca', async () => {
    await seedFriends('alice', 'bob')
    await assertSucceeds(sendBatch(alice(), 'alice').commit())
    await assertSucceeds(setDoc(doc(bob(), 'chats', 'alice_bob'), { readAt: { bob: serverTimestamp() } }, { merge: true }))
    await assertFails(setDoc(doc(bob(), 'chats', 'alice_bob'), { readAt: { alice: serverTimestamp() } }, { merge: true }))
    await assertFails(updateDoc(doc(bob(), 'chats', 'alice_bob'), { lastFrom: 'alice', lastMessageAt: serverTimestamp() }))
  })
  test('celebra un estudio en conjunto una vez por día', async () => {
    await seedFriends('alice', 'bob')
    const joint = (db, from, day) => {
      const b = writeBatch(db)
      b.set(doc(db, 'chats', 'alice_bob', 'messages', `joint-${day}`), {
        from, text: '¡Estudiaron juntos!', createdAt: serverTimestamp(), type: 'joint', day,
      })
      b.set(doc(db, 'chats', 'alice_bob'), {
        jointDays: arrayUnion(day), lastJointDay: day,
        lastMessageAt: serverTimestamp(), lastFrom: from, lastText: '¡Estudiaron juntos!', readAt: { [from]: serverTimestamp() },
      }, { merge: true })
      return b
    }
    await assertSucceeds(joint(alice(), 'alice', '2026-12-01').commit())
    // el otro detecta lo mismo: ya existe → falla sin duplicar
    await assertFails(joint(bob(), 'bob', '2026-12-01').commit())
    await assertSucceeds(joint(bob(), 'bob', '2026-12-03').commit())
  })
  test('no puede agregar días sin su felicitación ni borrar días', async () => {
    await seedFriends('alice', 'bob')
    await assertFails(setDoc(doc(alice(), 'chats', 'alice_bob'), { jointDays: ['2026-12-01'], lastJointDay: '2026-12-01' }, { merge: true }))
    await seed((db) => setDoc(doc(db, 'chats', 'alice_bob'), { jointDays: ['2026-12-01', '2026-12-02'], lastJointDay: '2026-12-02' }))
    await assertFails(updateDoc(doc(alice(), 'chats', 'alice_bob'), { jointDays: ['2026-12-01'] }))
  })
  test('el id de la felicitación debe coincidir con el día', async () => {
    await seedFriends('alice', 'bob')
    await assertFails(setDoc(doc(alice(), 'chats', 'alice_bob', 'messages', 'joint-2026-12-09'), {
      from: 'alice', text: 'x', createdAt: serverTimestamp(), type: 'joint', day: '2026-12-01',
    }))
  })
  test('borra sus mensajes pero no los del otro; nadie los edita', async () => {
    await seedFriends('alice', 'bob')
    await seed((db) => setDoc(doc(db, 'chats', 'alice_bob', 'messages', 'm1'), { from: 'alice', text: 'hola', createdAt: ago(1) }))
    await assertFails(deleteDoc(doc(bob(), 'chats', 'alice_bob', 'messages', 'm1')))
    await assertFails(updateDoc(doc(alice(), 'chats', 'alice_bob', 'messages', 'm1'), { text: 'chao' }))
    await assertSucceeds(deleteDoc(doc(alice(), 'chats', 'alice_bob', 'messages', 'm1')))
  })
})

describe('regalos', () => {
  test('envía regalo a un amigo con costo ≤ su saldo', async () => {
    await seedUser('bob', { totalMinutes: 120, spentMinutes: 30 })
    await seedFriends('alice', 'bob')
    await assertSucceeds(setDoc(doc(bob(), 'vouchers', 'g1'), giftData('bob', 'alice', 90)))
  })
  test('no puede regalar más que su saldo disponible (2h − 30m = 1h30)', async () => {
    await seedUser('bob', { totalMinutes: 120, spentMinutes: 30 })
    await seedFriends('alice', 'bob')
    await assertFails(setDoc(doc(bob(), 'vouchers', 'g1'), giftData('bob', 'alice', 91)))
  })
  test('no puede regalar a alguien que no es su amigo', async () => {
    await seedUser('bob', { totalMinutes: 120 })
    await assertFails(setDoc(doc(bob(), 'vouchers', 'g1'), giftData('bob', 'alice', 10)))
    await seedFriends('alice', 'bob', 'pending')
    await assertFails(setDoc(doc(bob(), 'vouchers', 'g1'), giftData('bob', 'alice', 10)))
  })
  test('no puede enviar en nombre de otro ni a sí mismo', async () => {
    await seedUser('bob', { totalMinutes: 120 })
    await seedUser('alice', { totalMinutes: 120 })
    await seedFriends('alice', 'bob')
    await assertFails(setDoc(doc(alice(), 'vouchers', 'g1'), giftData('bob', 'alice', 10)))
    await assertFails(setDoc(doc(alice(), 'vouchers', 'g2'), giftData('alice', 'alice', 10)))
  })
  test('no puede crear un regalo ya canjeado', async () => {
    await seedUser('bob', { totalMinutes: 120 })
    await seedFriends('alice', 'bob')
    await assertFails(setDoc(doc(bob(), 'vouchers', 'g1'), giftData('bob', 'alice', 10, { status: 'redeemed' })))
  })
  test('destinatario y remitente leen el regalo; un tercero no', async () => {
    await seedVoucher('v1')
    await assertSucceeds(getDoc(doc(alice(), 'vouchers', 'v1')))
    await assertSucceeds(getDoc(doc(bob(), 'vouchers', 'v1')))
    await assertFails(getDoc(doc(carol(), 'vouchers', 'v1')))
    await assertSucceeds(getDocs(query(collection(bob(), 'vouchers'), where('fromId', '==', 'bob'))))
    await assertSucceeds(getDocs(query(collection(alice(), 'vouchers'), where('userId', '==', 'alice'))))
  })
  test('canjea con saldo suficiente', async () => {
    await seedUser('alice', { totalMinutes: 100 })
    await seedVoucher('v1', { cost: 60 })
    await assertSucceeds(redeemBatch(alice(), 'alice', 'v1', 60).commit())
  })
  test('no canjea sin saldo suficiente', async () => {
    await seedUser('alice', { totalMinutes: 30 })
    await seedVoucher('v1', { cost: 60 })
    await assertFails(redeemBatch(alice(), 'alice', 'v1', 60).commit())
  })
  test('no puede pagar menos que el costo', async () => {
    await seedUser('alice', { totalMinutes: 100 })
    await seedVoucher('v1', { cost: 60 })
    await assertFails(redeemBatch(alice(), 'alice', 'v1', 1).commit())
  })
  test('no puede canjear dos veces', async () => {
    await seedUser('alice', { totalMinutes: 200 })
    await seedVoucher('v1', { cost: 60 })
    await assertSucceeds(redeemBatch(alice(), 'alice', 'v1', 60).commit())
    await assertFails(redeemBatch(alice(), 'alice', 'v1', 60).commit())
  })
  test('el remitente no puede canjear el regalo que envió', async () => {
    await seedUser('bob', { totalMinutes: 200 })
    await seedVoucher('v1', { cost: 60 })
    await assertFails(redeemBatch(bob(), 'bob', 'v1', 60).commit())
  })
  test('el destinatario no puede cambiar el costo', async () => {
    await seedVoucher('v1')
    await assertFails(updateDoc(doc(alice(), 'vouchers', 'v1'), { cost: 1 }))
  })
  test('el remitente edita mientras está disponible, respetando su saldo', async () => {
    await seedUser('bob', { totalMinutes: 100 })
    await seedVoucher('v1', { cost: 60 })
    await assertSucceeds(updateDoc(doc(bob(), 'vouchers', 'v1'), { title: 'Pizza', cost: 100 }))
    await assertFails(updateDoc(doc(bob(), 'vouchers', 'v1'), { cost: 101 }))
  })
  test('el remitente retira un regalo disponible pero no uno canjeado', async () => {
    await seedVoucher('v1')
    await seedVoucher('v2', { status: 'redeemed', redeemedAt: ago(1) })
    await assertSucceeds(deleteDoc(doc(bob(), 'vouchers', 'v1')))
    await assertFails(deleteDoc(doc(bob(), 'vouchers', 'v2')))
    await assertFails(deleteDoc(doc(alice(), 'vouchers', 'v2')))
  })
  test('el remitente marca entregado; el destinatario no', async () => {
    await seedVoucher('v1', { status: 'redeemed', redeemedAt: ago(1) })
    await assertFails(updateDoc(doc(alice(), 'vouchers', 'v1'), { status: 'delivered', deliveredAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(doc(bob(), 'vouchers', 'v1'), { status: 'delivered', deliveredAt: serverTimestamp() }))
  })
  test('moderador revierte devolviendo minutos y elimina', async () => {
    await seedUser('alice', { totalMinutes: 100, spentMinutes: 60 })
    await seedVoucher('v1', { cost: 60, status: 'redeemed', redeemedAt: ago(1) })
    const db = admin()
    const b = writeBatch(db)
    b.update(doc(db, 'vouchers', 'v1'), { status: 'available', redeemedAt: null, deliveredAt: null })
    b.update(doc(db, 'users', 'alice'), { spentMinutes: increment(-60) })
    await assertSucceeds(b.commit())
    await assertSucceeds(deleteDoc(doc(db, 'vouchers', 'v1')))
  })
})

describe('tareas', () => {
  test('CRUD de tareas propias, no ajenas', async () => {
    await seedUser('alice')
    const t = { title: 'Leer', estimate: 2, completed: 0, done: false, createdAt: serverTimestamp() }
    await assertSucceeds(setDoc(doc(alice(), 'users', 'alice', 'tasks', 't1'), t))
    await assertSucceeds(updateDoc(doc(alice(), 'users', 'alice', 'tasks', 't1'), { done: true }))
    await assertFails(setDoc(doc(bob(), 'users', 'alice', 'tasks', 't2'), t))
  })
})
