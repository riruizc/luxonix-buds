// LUXONIX — interacciones de la página (vanilla JS)

// Función de Supabase que valida el código y entrega el enlace temporal de descarga.
const VERIFICAR_URL = 'https://owouekgecoouwqimyyaj.supabase.co/functions/v1/verificar_web';

// El enlace firmado dura 5 minutos; lo renovamos si tiene más de 4.
const ENLACE_VIGENTE_MS = 4 * 60 * 1000;
const TIEMPO_ESPERA_MS = 15000;
const CLAVE_SESION = 'luxonix_codigo';

const MENSAJES = {
  CODIGO_INVALIDO: 'Revisa tu código. No lo encontramos.',
  NO_ACTIVO: 'Este código no está activo. Escríbenos por WhatsApp.',
  DEMASIADOS_INTENTOS: 'Hiciste demasiados intentos. Espera 15 minutos e inténtalo de nuevo.',
  RED: 'No pudimos validar tu código. Revisa tu conexión e inténtalo de nuevo.',
};

let codigoValido = null;
let enlace = null;
let enlaceObtenidoEn = 0;

document.addEventListener('DOMContentLoaded', () => {
  initAccordion();
  initGate();
});

/* ---------- Puerta del código ---------- */

function initGate() {
  const form = document.getElementById('gate');
  const input = document.getElementById('codigo');
  const btnDescargar = document.getElementById('btn-descargar');

  // Muestra el código en mayúsculas mientras se escribe.
  input.addEventListener('input', () => {
    const pos = input.selectionStart;
    input.value = input.value.toUpperCase();
    try { input.setSelectionRange(pos, pos); } catch (e) { /* algunos navegadores no lo permiten */ }
    mostrarMensaje('', '');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const codigo = limpiar(input.value);
    if (!codigo) {
      mostrarMensaje('Escribe tu código de activación.', 'error');
      input.focus();
      return;
    }
    await validar(codigo, true);
  });

  btnDescargar.addEventListener('click', descargar);

  // Si el cliente ya validó en esta pestaña (por ejemplo, recargó la página), revalidamos solos.
  const guardado = leerSesion();
  if (guardado) {
    input.value = guardado;
    validar(guardado, false);
  }
}

function limpiar(texto) {
  return String(texto || '').toUpperCase().replace(/\s+/g, '');
}

async function validar(codigo, irADescarga) {
  ocupado(true);
  mostrarMensaje('Validando…', '');

  const r = await pedirEnlace(codigo);
  ocupado(false);

  if (r.ok) {
    codigoValido = codigo;
    enlace = r.url;
    enlaceObtenidoEn = Date.now();
    guardarSesion(codigo);
    mostrarMensaje('¡Código válido!', 'ok');
    desbloquear(r.producto, r.color, irADescarga);
  } else {
    borrarSesion();
    mostrarMensaje(MENSAJES[r.motivo] || MENSAJES.RED, 'error');
  }
}

async function pedirEnlace(codigo) {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), TIEMPO_ESPERA_MS);
  try {
    const resp = await fetch(VERIFICAR_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codigo }),
      signal: control.signal,
    });
    const datos = await resp.json().catch(() => null);
    if (datos && typeof datos.ok === 'boolean') return datos;
    return { ok: false, motivo: 'RED' };
  } catch (e) {
    return { ok: false, motivo: 'RED' };
  } finally {
    clearTimeout(temporizador);
  }
}

function desbloquear(producto, color, irADescarga) {
  const contenido = document.getElementById('contenido');
  const etiqueta = document.getElementById('producto-ok');
  const detalle = [producto, color].filter(Boolean).join(' · ');
  etiqueta.textContent = detalle ? `Código válido · ${detalle}` : 'Código válido';
  contenido.hidden = false;
  if (irADescarga) {
    document.getElementById('descarga').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function descargar() {
  const msg = document.getElementById('descarga-msg');
  msg.textContent = '';
  if (!codigoValido) return;

  // Si el enlace ya está por vencer, pedimos uno nuevo.
  if (!enlace || Date.now() - enlaceObtenidoEn > ENLACE_VIGENTE_MS) {
    const btn = document.getElementById('btn-descargar');
    btn.disabled = true;
    btn.textContent = 'Preparando descarga…';
    const r = await pedirEnlace(codigoValido);
    btn.disabled = false;
    btn.textContent = 'Descargar aplicación';
    if (!r.ok) {
      msg.textContent = MENSAJES[r.motivo] || MENSAJES.RED;
      return;
    }
    enlace = r.url;
    enlaceObtenidoEn = Date.now();
  }

  window.location.href = enlace;
}

function ocupado(si) {
  const btn = document.getElementById('gate-btn');
  btn.disabled = si;
  btn.textContent = si ? 'Validando…' : 'Validar código';
}

function mostrarMensaje(texto, tipo) {
  const el = document.getElementById('gate-msg');
  el.textContent = texto;
  el.className = 'gate__msg' + (tipo ? ` gate__msg--${tipo}` : '');
}

// sessionStorage puede no estar disponible (modo incógnito estricto): siempre con try/catch.
function leerSesion() {
  try { return sessionStorage.getItem(CLAVE_SESION); } catch (e) { return null; }
}
function guardarSesion(codigo) {
  try { sessionStorage.setItem(CLAVE_SESION, codigo); } catch (e) { /* sin almacenamiento */ }
}
function borrarSesion() {
  try { sessionStorage.removeItem(CLAVE_SESION); } catch (e) { /* sin almacenamiento */ }
}

/* ---------- Preguntas frecuentes ---------- */

function initAccordion() {
  const items = document.querySelectorAll('.accordion__item');

  items.forEach((button) => {
    button.addEventListener('click', () => {
      const isOpen = button.getAttribute('aria-expanded') === 'true';
      const panel = button.nextElementSibling;

      // Cierra los demás acordeones abiertos (comportamiento tipo "solo uno a la vez")
      items.forEach((other) => {
        if (other !== button) {
          other.setAttribute('aria-expanded', 'false');
          other.nextElementSibling.style.maxHeight = null;
        }
      });

      if (isOpen) {
        button.setAttribute('aria-expanded', 'false');
        panel.style.maxHeight = null;
      } else {
        button.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });
}
