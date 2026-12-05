// Avaliações públicas do Studio. Cada conta tem um único documento em
// studio-avaliacoes/{uid}. As regras do Firestore (nardoto-firebase/firestore.rules)
// só aceitam a gravação de quem entrou com o Google e já tem cadastro no Studio (users/{uid}),
// com o nome real da conta Google. Ninguém avalia sem conta, em nome de outro ou duas vezes.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js'
import { getAuth, signInWithPopup, signOut, onAuthStateChanged, GoogleAuthProvider } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js'
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, orderBy, limit, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js'

const app = initializeApp({
  apiKey: 'AIzaSyBQPGu8l-JQqjHRubcAcYeUK7aIgH7vPIE',
  authDomain: 'nardoto-labs.web.app',
  projectId: 'tradutor-profissional-ai',
  storageBucket: 'tradutor-profissional-ai.firebasestorage.app',
  messagingSenderId: '943297790089',
  appId: '1:943297790089:web:75c2fa533bbe1310d2c658'
}, 'avaliacoes-studio')
const auth = getAuth(app)
const db = getFirestore(app)
const COLECAO = 'studio-avaliacoes'
// Tradução pt/en gerada no servidor a cada publicação (nardoto-firebase/functions/avaliacoes-traducao.js).
const TRADUCOES = 'studio-avaliacoes-traducoes'
let traducoes = new Map()
const MIN = 10, MAX = 1000

const TEXTOS = {
  pt: {
    label: 'Avaliações', titulo: 'O que diz quem usa o Studio',
    travaTitulo: 'Avalie o Studio',
    travaTexto: 'Entre com a sua conta do Studio e conte o que achou.',
    entrar: 'Entrar com Google', sair: 'Sair', suaNota: 'Sua nota', seuComentario: 'Seu comentário',
    placeholder: 'Conte como o Studio ajuda no seu canal...', publicar: 'Publicar avaliação',
    atualizar: 'Salvar alterações', excluir: 'Excluir', editar: 'Editar avaliação', cancelar: 'Cancelar', confirmarExcluir: 'Confirmar exclusão',
    enviando: 'Enviando...', publicada: 'Avaliação publicada. Obrigado!',
    escolhaNota: 'Escolha de 1 a 5 estrelas.', textoCurto: `Escreva pelo menos ${MIN} caracteres.`,
    semCadastro: 'Para avaliar, use a mesma conta Google que você usa no Studio.',
    baixar: 'Baixar o Studio', erro: 'Não foi possível concluir. Tente de novo.',
    erroLogin: 'Não foi possível entrar com o Google.', vazio: 'Ainda não há avaliações. Seja a primeira pessoa a avaliar.',
    carregando: 'Carregando avaliações...', verificado: 'Conta verificada',
    verMais: 'Ver completo', verMenos: 'Ver menos',
    total: n => n === 1 ? '1 avaliação' : `${n} avaliações`, caracteres: n => `${n}/${MAX}`
  },
  en: {
    label: 'Reviews', titulo: 'What Studio users say',
    travaTitulo: 'Rate Studio',
    travaTexto: 'Sign in with your Studio account and tell us what you think.',
    entrar: 'Sign in with Google', sair: 'Sign out', suaNota: 'Your rating', seuComentario: 'Your review',
    placeholder: 'Tell us how Studio helps your channel...', publicar: 'Post review',
    atualizar: 'Save changes', excluir: 'Delete', editar: 'Edit review', cancelar: 'Cancel', confirmarExcluir: 'Confirm delete',
    enviando: 'Sending...', publicada: 'Review posted. Thank you!',
    escolhaNota: 'Choose 1 to 5 stars.', textoCurto: `Write at least ${MIN} characters.`,
    semCadastro: 'To leave a review, use the same Google account you use in Studio.',
    baixar: 'Download Studio', erro: 'Something went wrong. Please try again.',
    erroLogin: 'Couldn’t sign in with Google.', vazio: 'No reviews yet. Be the first to leave one.',
    carregando: 'Loading reviews...', verificado: 'Verified account',
    verMais: 'Read full review', verMenos: 'Show less',
    total: n => n === 1 ? '1 review' : `${n} reviews`, caracteres: n => `${n}/${MAX}`
  }
}
const idioma = () => document.documentElement.lang.startsWith('pt') ? 'pt' : 'en'
const t = chave => TEXTOS[idioma()][chave]

const $ = id => document.getElementById(id)
const raiz = $('avaliacoes')
let usuario = null, cadastrado = false, minha = null, nota = 0, avaliacoes = null, confirmando = false, editando = false

function esc (s) {
  const d = document.createElement('div')
  d.textContent = String(s ?? '')
  return d.innerHTML
}
const estrelas = n => '★'.repeat(n) + `<span class="vazia">${'★'.repeat(5 - n)}</span>`
const fotoSegura = url => typeof url === 'string' && url.startsWith('https://') ? url : ''
function avatar (foto, nome) {
  const url = fotoSegura(foto)
  return url
    ? `<img src="${esc(url)}" alt="" referrerpolicy="no-referrer" loading="lazy">`
    : `<span class="av-avatar">${esc((nome || '?').trim().charAt(0).toUpperCase())}</span>`
}
function dataCurta (ts) {
  if (!ts?.toDate) return ''
  return ts.toDate().toLocaleDateString(idioma() === 'pt' ? 'pt-BR' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' })
}
// Mostra a tradução do idioma da página; se ainda não houver (ou for de um texto antigo), o original.
function textoNoIdioma (a) {
  const tr = traducoes.get(a.id)
  const traduzido = tr && tr.fonte === a.texto ? tr[idioma()] : ''
  return typeof traduzido === 'string' && traduzido ? traduzido : a.texto
}
function mensagem (texto, erro = false) {
  const el = $('av-msg')
  el.textContent = texto || ''
  el.classList.toggle('erro', erro)
}

function aplicarTextos () {
  raiz.querySelectorAll('[data-av]').forEach(el => { el.textContent = t(el.dataset.av) })
  $('av-texto').placeholder = t('placeholder')
}

function renderConta () {
  const lado = $('av-conta')
  if (!usuario) {
    lado.innerHTML = `<button class="av-btn-google" type="button" id="av-entrar">
      <svg viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.87 2.69-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.91-2.26c-.8.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.96 10.71A5.41 5.41 0 0 1 3.68 9c0-.59.1-1.17.28-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.04l3-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58z"/></svg>
      ${esc(t('entrar'))}</button>`
    $('av-entrar').onclick = entrar
  } else {
    lado.innerHTML = `<div class="av-usuario">${avatar(usuario.photoURL, usuario.displayName)}
      <span>${esc((usuario.displayName || '').split(' ')[0])}</span>
      <button class="av-btn-sair" type="button" id="av-sair">${esc(t('sair'))}</button></div>`
    $('av-sair').onclick = () => signOut(auth)
  }
  // Quem já avaliou vê só a própria avaliação (com "Editar"); o quadro e o formulário somem.
  const jaAvaliou = Boolean(usuario && minha)
  raiz.querySelector('.av-trava').style.display = jaAvaliou ? 'none' : ''
  $('av-form').hidden = !(usuario && cadastrado && (!minha || editando))
  $('av-sem-cadastro').hidden = !(usuario && !cadastrado)
  renderForm()
}

function renderForm () {
  $('av-escolha').querySelectorAll('button').forEach(b => b.classList.toggle('ativa', Number(b.dataset.n) <= nota))
  $('av-publicar').textContent = t(minha ? 'atualizar' : 'publicar')
  $('av-excluir').hidden = !minha
  $('av-excluir').textContent = t(confirmando ? 'confirmarExcluir' : 'excluir')
  $('av-contador').textContent = t('caracteres')($('av-texto').value.length)
}

function renderLista () {
  const lista = $('av-lista')
  if (avaliacoes === null) { lista.innerHTML = `<p class="av-vazio">${esc(t('carregando'))}</p>`; return }
  const total = avaliacoes.length
  const media = total ? avaliacoes.reduce((s, a) => s + a.nota, 0) / total : 0
  $('av-media').textContent = total ? media.toFixed(1).replace('.', idioma() === 'pt' ? ',' : '.') : '-'
  $('av-media-estrelas').innerHTML = estrelas(Math.round(media))
  $('av-total').textContent = t('total')(total)
  $('av-media').parentElement.style.display = total ? '' : 'none'
  if (!total) { lista.innerHTML = `<p class="av-vazio">${esc(t('vazio'))}</p>`; return }
  const meuId = usuario && minha ? usuario.uid : null
  const card = (a, minhaCard = false) => `
    <article class="av-item"${minhaCard ? '' : ' aria-hidden="__copia__"'}>
      <div class="av-item-topo">${avatar(a.foto, a.nome)}
        <div><div class="av-item-nome">${esc(a.nome)}</div>
        <div class="av-item-meta"><span class="av-estrelas" aria-label="${a.nota}/5">${estrelas(a.nota)}</span>
        <span>${esc(dataCurta(a.atualizadoEm))}</span></div></div>
      </div>
      <p>${esc(textoNoIdioma(a))}</p>
      <button type="button" class="av-ver-mais" aria-expanded="false" hidden>${esc(t('verMais'))}</button>
      <div class="av-item-meta" style="margin-top:10px"><span class="av-selo">${esc(t('verificado'))}</span>
        ${minhaCard ? `<button type="button" class="av-editar" id="av-editar">${esc(t(editando ? 'cancelar' : 'editar'))}</button>` : ''}</div>
    </article>`
  // A própria avaliação fica parada no topo (com o Editar); as dos outros passam no carrossel.
  const mine = meuId && avaliacoes.find(a => a.id === meuId)
  const outras = avaliacoes.filter(a => a.id !== meuId)
  const cards = copia => outras.map(a => card(a).replace('aria-hidden="__copia__"', copia ? 'aria-hidden="true"' : '')).join('')
  let html = mine ? `<div class="av-minha">${card(mine, true)}</div>` : ''
  if (outras.length >= 3) {
    html += `<div class="av-trilho"><div class="av-faixa" style="--duracao:${outras.length * 7}s">${cards(false)}${cards(true)}</div></div>`
  } else if (outras.length) {
    html += `<div class="av-grade">${cards(false)}</div>`
  }
  lista.innerHTML = html
  if (mine) $('av-editar').onclick = alternarEdicao
  ativarVerMais(lista)
}

function ativarVerMais (lista) {
  const medir = () => {
    lista.querySelectorAll('.av-item').forEach(item => {
      const p = item.querySelector('p')
      const btn = item.querySelector('.av-ver-mais')
      if (!p || !btn || item.classList.contains('expandido')) return
      btn.hidden = p.scrollHeight <= p.clientHeight + 2
    })
  }
  requestAnimationFrame(medir)
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir)
}

$('av-lista').addEventListener('click', e => {
  const btn = e.target.closest('.av-ver-mais')
  if (!btn) return
  const item = btn.closest('.av-item')
  if (!item) return
  const aberto = item.classList.toggle('expandido')
  btn.textContent = t(aberto ? 'verMenos' : 'verMais')
  btn.setAttribute('aria-expanded', String(aberto))
  const trilho = item.closest('.av-trilho')
  if (trilho) trilho.classList.toggle('pausado', Boolean(trilho.querySelector('.av-item.expandido')))
})

function alternarEdicao () {
  editando = !editando
  confirmando = false
  nota = minha.nota
  $('av-texto').value = minha.texto || ''
  mensagem('')
  renderConta()
  renderLista()
  if (editando) $('av-form').scrollIntoView({ behavior: 'smooth', block: 'center' })
}

async function carregar () {
  try {
    const [snap, trad] = await Promise.all([
      getDocs(query(collection(db, COLECAO), orderBy('atualizadoEm', 'desc'), limit(300))),
      getDocs(collection(db, TRADUCOES)).catch(() => null)
    ])
    traducoes = new Map((trad?.docs || []).map(d => [d.id, d.data()]))
    avaliacoes = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .filter(a => Number.isInteger(a.nota) && a.nota >= 1 && a.nota <= 5)
  } catch (e) {
    console.error('[avaliacoes] leitura', e)
    avaliacoes = []
  }
  renderLista()
}

async function entrar () {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider())
  } catch (e) {
    if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') mensagem(t('erroLogin'), true)
  }
}

async function publicar () {
  const texto = $('av-texto').value.trim()
  if (nota < 1) return mensagem(t('escolhaNota'), true)
  if (texto.length < MIN) return mensagem(t('textoCurto'), true)
  const botao = $('av-publicar')
  botao.disabled = true
  botao.textContent = t('enviando')
  try {
    const dados = {
      nota, texto,
      nome: usuario.displayName || 'Usuário',
      foto: usuario.photoURL || '',
      atualizadoEm: serverTimestamp()
    }
    dados.criadoEm = minha?.criadoEm ?? serverTimestamp()
    await setDoc(doc(db, COLECAO, usuario.uid), dados)
    minha = (await getDoc(doc(db, COLECAO, usuario.uid))).data()
    editando = false
    await carregar()
    setTimeout(carregar, 10000) // a tradução chega do servidor alguns segundos depois
  } catch (e) {
    console.error('[avaliacoes] gravação', e)
    mensagem(t('erro'), true)
  }
  botao.disabled = false
  renderConta()
}

async function excluir () {
  if (!confirmando) { confirmando = true; return renderForm() }
  confirmando = false
  try {
    await deleteDoc(doc(db, COLECAO, usuario.uid))
    minha = null; nota = 0; editando = false; $('av-texto').value = ''
    mensagem('')
    await carregar()
  } catch (e) {
    console.error('[avaliacoes] exclusão', e)
    mensagem(t('erro'), true)
  }
  renderConta()
}

$('av-escolha').addEventListener('click', e => {
  const b = e.target.closest('button[data-n]')
  if (!b) return
  nota = Number(b.dataset.n)
  renderForm()
})
$('av-texto').addEventListener('input', renderForm)
$('av-publicar').addEventListener('click', publicar)
$('av-excluir').addEventListener('click', excluir)

onAuthStateChanged(auth, async user => {
  usuario = user; cadastrado = false; minha = null; nota = 0; confirmando = false; editando = false
  $('av-texto').value = ''
  mensagem('')
  if (user) {
    try {
      const [conta, propria] = await Promise.all([
        getDoc(doc(db, 'users', user.uid)),
        getDoc(doc(db, COLECAO, user.uid))
      ])
      cadastrado = conta.exists()
      if (propria.exists()) {
        minha = propria.data()
        nota = minha.nota
        $('av-texto').value = minha.texto || ''
      }
    } catch (e) {
      console.error('[avaliacoes] conta', e)
    }
  }
  renderConta()
  renderLista()
})

// A página troca de idioma por setLang (index.html); refaz os textos desta seção junto.
const setLangOriginal = window.setLang
if (typeof setLangOriginal === 'function') {
  window.setLang = lang => { setLangOriginal(lang); aplicarTextos(); renderConta(); renderLista() }
}

aplicarTextos()
renderConta()
renderLista()
carregar()
