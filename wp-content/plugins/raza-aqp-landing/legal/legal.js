/* =========================================================
   Club Raza AQP · Cookies, mapa, formulario de contacto e índice legal
   - Al llegar solo funcionan las cookies necesarias. Nada de terceros se carga
     antes de que la persona elija (Aceptar todas, Rechazar todas o Configurar).
   - La elección se guarda 6 meses en la cookie "raza_cookies" y se puede cambiar
     cuando se quiera desde "Configurar cookies" (pie de página).
   - Scripts futuros (por ejemplo, Google Analytics) se escriben como
     <script type="text/plain" data-cookies="analitica" src="…"> y solo se activan
     con permiso de esa categoría.
   No se carga dentro del constructor de Divi.
   ========================================================= */

(() => {
  const COOKIE = 'raza_cookies';
  const VERSION = 2;            // si cambian las categorías, súbela: se vuelve a preguntar
  // Desde el 4 de diciembre de 2026 no hay mapa ni nada opcional: el aviso no se abre solo y
  // «Configurar cookies» muestra un panel informativo. Si vuelve el mapa, pon «terceros» en
  // 'opcional', sube VERSION y actualiza la Política de cookies: el aviso vuelve a pedir permiso.
  const DIAS = 180;
  const POLITICA = (window.razaLegal && window.razaLegal.politicaCookies) || '/politica-de-cookies/';

  const CATEGORIAS = [
    {
      id: 'necesarias', titulo: 'Necesarias', estado: 'siempre', icono: 'escudo',
      texto: 'Hacen que la web funcione y recuerdan tu elección. No se pueden desactivar.',
      lista: ['Tu elección de cookies (6 meses)', 'Sesión de quienes administran la web'],
    },
    {
      id: 'terceros', titulo: 'Mapas y terceros', estado: 'no-usada', icono: 'ubicacion',
      texto: 'Cargarían contenido de otras webs, como un mapa de Google Maps. Hoy no cargamos contenido de terceros.',
      lista: [],
    },
    {
      id: 'analitica', titulo: 'Analíticas', estado: 'no-usada', icono: 'grafico',
      texto: 'Medirían cómo se usa la web. Hoy no usamos ninguna herramienta de analítica.',
      lista: [],
    },
    {
      id: 'marketing', titulo: 'Publicidad', estado: 'no-usada', icono: 'megafono',
      texto: 'Mostrarían publicidad personalizada. No usamos cookies de publicidad.',
      lista: [],
    },
  ];
  const OPCIONALES = CATEGORIAS.filter((c) => c.estado === 'opcional').map((c) => c.id);
  const SOLO_INFORMA = OPCIONALES.length === 0;   // nada que aceptar o rechazar

  const ICONOS = {
    galleta: '<circle cx="12" cy="12" r="9.5"/><circle cx="8.5" cy="9" r="1.2"/><circle cx="14.5" cy="8" r="1"/><circle cx="15.5" cy="14.5" r="1.3"/><circle cx="9.5" cy="15" r="1"/><path d="M12 12.2h.01"/>',
    escudo: '<path d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    ubicacion: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    megafono: '<path d="M3 10v4a1 1 0 0 0 1 1h2l5 4V5L6 9H4a1 1 0 0 0-1 1Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
    externo: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  };
  const svg = (nombre, clase = 'ico') => `<svg class="${clase}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONOS[nombre]}</svg>`;
  const crear = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  /* ---------- La elección guardada ---------- */
  function leer() {
    const par = document.cookie.split('; ').find((c) => c.startsWith(`${COOKIE}=`));
    if (!par) return null;
    try {
      const estado = JSON.parse(decodeURIComponent(par.slice(COOKIE.length + 1)));
      return estado && estado.v === VERSION ? estado : null;
    } catch { return null; }
  }
  function guardar(permisos) {
    const estado = { v: VERSION, fecha: new Date().toISOString() };
    OPCIONALES.forEach((id) => { estado[id] = Boolean(permisos[id]); });
    const seguro = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(estado))}; Max-Age=${DIAS * 86400}; Path=/; SameSite=Lax${seguro}`;
    // un script ya activado no se puede "apagar": si se retira su permiso, se recarga la página sin él
    const retirado = [...activados].some((id) => !estado[id]);
    aplicar(estado);
    if (retirado) location.reload();
    return estado;
  }
  let actual = leer();
  const activados = new Set();
  const permitido = (id) => id === 'necesarias' || Boolean(actual && actual[id]);

  /* Activa los scripts que esperaban permiso y avisa al resto de la página (mapa) */
  function aplicar(estado) {
    actual = estado;
    document.querySelectorAll('script[type="text/plain"][data-cookies]').forEach((espera) => {
      if (!permitido(espera.dataset.cookies)) return;
      activados.add(espera.dataset.cookies);
      const script = document.createElement('script');
      [...espera.attributes].forEach((a) => { if (!['type', 'data-cookies'].includes(a.name)) script.setAttribute(a.name, a.value); });
      script.text = espera.text;
      espera.replaceWith(script);
    });
    document.dispatchEvent(new CustomEvent('raza:cookies', { detail: estado }));
  }

  /* ---------- Panel de cookies ---------- */
  let panel = null;
  let volverFoco = null;

  function tarjeta(c) {
    const marcado = c.estado === 'siempre' || (c.estado === 'opcional' && permitido(c.id));
    const control = c.estado === 'no-usada'
      ? '<span class="cookies__sello">No usamos</span>'
      : `<label class="interruptor">
           <input type="checkbox" role="switch" data-categoria="${c.id}" ${marcado ? 'checked' : ''} ${c.estado === 'siempre' ? 'disabled' : ''}
             aria-describedby="cookies-texto-${c.id}">
           <span class="interruptor__pista" aria-hidden="true"></span>
           <span class="visualmente-oculto">${c.titulo}${c.estado === 'siempre' ? ' (siempre activas)' : ''}</span>
         </label>`;
    const lista = c.lista.length ? `<ul class="cookies__lista">${c.lista.map((i) => `<li>${i}</li>`).join('')}</ul>` : '';
    return `<div class="cookies__tarjeta${c.estado === 'no-usada' ? ' cookies__tarjeta--apagada' : ''}">
        <div class="cookies__tarjeta-cabeza">${svg(c.icono, 'cookies__icono')}<h3>${c.titulo}</h3>${control}</div>
        <p id="cookies-texto-${c.id}">${c.texto}</p>${lista}
      </div>`;
  }

  function armarPanel() {
    panel = crear(`
      <section class="cookies" role="dialog" aria-modal="false" aria-labelledby="cookies-titulo" aria-describedby="cookies-intro" hidden>
        <div class="cookies__caja">
          <div class="cookies__cabeza">
            ${svg('galleta', 'cookies__galleta')}
            <div>
              <p class="etiqueta">Cookies</p>
              <h2 class="cookies__titulo" id="cookies-titulo" tabindex="-1">Gestiona tus preferencias de cookies</h2>
              <p class="cookies__intro" id="cookies-intro">${SOLO_INFORMA
                ? 'Esta web solo usa las cookies necesarias para funcionar. No cargamos contenido de terceros ni usamos cookies de analítica o de publicidad, así que no hay nada que tengas que aceptar.'
                : 'Usamos cookies necesarias para que la web funcione. Con tu permiso cargamos el mapa de Google Maps, que instala sus propias cookies. No usamos cookies de analítica ni de publicidad. Puedes aceptar todas, rechazar las opcionales o elegir.'}
                <a href="${POLITICA}">Ver nuestra Política de cookies</a></p>
            </div>
            <button class="cookies__cerrar" type="button" data-accion="cerrar" aria-label="${SOLO_INFORMA ? 'Cerrar' : 'Cerrar sin cambiar tu elección'}">${svg('cerrar')}</button>
          </div>
          <div class="cookies__tarjetas" data-tarjetas>${CATEGORIAS.map(tarjeta).join('')}</div>
          <div class="cookies__acciones">${SOLO_INFORMA
            ? '<button class="boton boton--amarillo" type="button" data-accion="cerrar">Entendido</button>'
            : `<button class="boton boton--blanco" type="button" data-accion="rechazar">Rechazar todas</button>
            <button class="boton boton--claro" type="button" data-accion="configurar" aria-expanded="false">Configurar</button>
            <button class="boton boton--claro cookies__guardar" type="button" data-accion="guardar">Guardar mi selección</button>
            <button class="boton boton--amarillo" type="button" data-accion="aceptar">Aceptar todas</button>`}
          </div>
        </div>
      </section>`);
    panel.addEventListener('click', (e) => {
      const accion = e.target.closest('[data-accion]')?.dataset.accion;
      if (!accion) return;
      if (accion === 'configurar') return detallar(true);
      // la X cierra sin guardar: si aún no hay elección, el aviso vuelve en la próxima página
      if (accion === 'cerrar') return cerrar();
      const permisos = {};
      if (accion === 'aceptar') OPCIONALES.forEach((id) => { permisos[id] = true; });
      if (accion === 'guardar') panel.querySelectorAll('[data-categoria]').forEach((c) => { permisos[c.dataset.categoria] = c.checked; });
      guardar(permisos);
      cerrar();
    });
    panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') cerrar();   // igual que la X: no cambia la elección
    });
    document.body.append(panel);
  }

  function detallar(si) {
    panel.classList.toggle('cookies--detalle', si);
    panel.querySelector('[data-accion="configurar"]')?.setAttribute('aria-expanded', String(si));
    if (si) panel.querySelector('[data-tarjetas] input:not([disabled])')?.focus();
  }

  function abrir(detalle = false, conFoco = false) {
    if (!panel) armarPanel();
    // refleja la elección vigente en los interruptores
    panel.querySelectorAll('[data-categoria]').forEach((c) => {
      if (!c.disabled) c.checked = permitido(c.dataset.categoria);
    });
    detallar(detalle);
    panel.hidden = false;
    document.documentElement.classList.add('cookies-abierto');
    if (conFoco) {
      volverFoco = document.activeElement;
      panel.querySelector('#cookies-titulo').focus();
    }
  }
  function cerrar() {
    panel.hidden = true;
    document.documentElement.classList.remove('cookies-abierto');
    volverFoco?.focus?.();
    volverFoco = null;
  }

  // "Configurar cookies" en el pie (o cualquier enlace a #cookies) abre el panel completo
  document.addEventListener('click', (e) => {
    const enlace = e.target.closest('a[href="#cookies"], a[href$="/#cookies"], .abrir-cookies');
    if (!enlace) return;
    e.preventDefault();
    abrir(true, true);
  });

  /* ---------- Mapa de Google: solo con permiso de "Mapas" ---------- */
  // Solo se aceptan URL https (evita javascript:/data: si un atributo data-* llegara a alterarse)
  const urlSegura = (v) => { try { const x = new URL(v, location.href); return x.protocol === 'https:' ? x.href.replace(/["<>]/g, encodeURIComponent) : '#'; } catch { return '#'; } };
  function configurarMapas() {
    document.querySelectorAll('[data-mapa]').forEach((mapa) => {
      const titulo = mapa.dataset.titulo || 'Mapa';
      const aviso = crear(`
        <div class="mapa__aviso">
          ${svg('ubicacion', 'mapa__pin')}
          <p class="mapa__titulo">El mapa está en pausa</p>
          <p class="mapa__texto">Lo muestra Google Maps, que instala sus propias cookies. Se carga solo si lo autorizas.</p>
          <div class="mapa__acciones">
            <button class="boton boton--amarillo" type="button" data-cargar-mapa>Cargar el mapa</button>
            <a class="mapa__enlace" href="${urlSegura(mapa.dataset.enlace)}" target="_blank" rel="noopener noreferrer">Abrir en Google Maps ${svg('externo')}</a>
          </div>
          <p class="mapa__nota">Al cargarlo aceptas las cookies de «Mapas»: guardamos ese permiso 6 meses y Google recibe tu dirección IP para mostrar el mapa. Puedes retirarlo en <a href="#cookies">Configurar cookies</a>.</p>
        </div>`);
      const pintar = () => {
        const marco = mapa.querySelector('iframe');
        if (permitido('terceros')) {
          if (marco) return;
          aviso.remove();
          const iframe = document.createElement('iframe');
          iframe.src = urlSegura(mapa.dataset.src);
          iframe.title = titulo;
          iframe.loading = 'lazy';
          iframe.referrerPolicy = 'no-referrer-when-downgrade';
          iframe.allowFullscreen = true;
          mapa.append(iframe);
          mapa.classList.add('mapa--cargado');
        } else {
          marco?.remove();
          mapa.classList.remove('mapa--cargado');
          if (!aviso.isConnected) mapa.append(aviso);
        }
      };
      aviso.querySelector('[data-cargar-mapa]').addEventListener('click', () => {
        const permisos = {};
        OPCIONALES.forEach((id) => { permisos[id] = permitido(id); });
        permisos.terceros = true;
        guardar(permisos);
        panel && !panel.hidden && cerrar();
      });
      document.addEventListener('raza:cookies', pintar);
      pintar();
    });
  }

  /* ---------- Formulario de contacto ---------- */
  function configurarFormulario() {
    const form = document.querySelector('[data-contacto]');
    if (!form) return;
    const inicio = Date.now();
    const estado = form.querySelector('[data-contacto-estado]');
    const boton = form.querySelector('[type="submit"]');
    const avisar = (texto, tipo) => {
      estado.textContent = texto;
      estado.className = `contacto-form__estado contacto-form__estado--${tipo}`;
    };

    // «Enviar» se activa recién cuando están marcadas las dos autorizaciones obligatorias.
    // (Sin JavaScript el botón queda activo y el servidor igual rechaza el envío sin ellas.)
    const requisito = document.createElement('p');
    requisito.className = 'contacto-form__requisito';
    requisito.id = 'contacto-requisito';
    requisito.textContent = 'Marca las dos autorizaciones obligatorias para poder enviar tu mensaje.';
    boton.after(requisito);
    boton.setAttribute('aria-describedby', requisito.id);
    let enviando = false;
    const actualizarBoton = () => {
      const aceptadas = form.elements.declaracion.checked && form.elements.privacidad.checked;
      boton.disabled = enviando || !aceptadas;
      boton.classList.toggle('enviando', enviando);
      requisito.hidden = aceptadas;
    };
    form.addEventListener('change', actualizarBoton);
    form.addEventListener('reset', () => setTimeout(actualizarBoton));
    actualizarBoton();

    // sin JavaScript, el servidor vuelve con ?contacto=enviado o =error
    const vuelta = new URLSearchParams(location.search).get('contacto');
    if (vuelta === 'enviado') avisar('¡Gracias! Recibimos tu mensaje y te responderemos por correo.', 'ok');
    if (vuelta === 'error') avisar('No pudimos enviar tu mensaje. Revisa los datos e inténtalo otra vez.', 'error');

    const marcar = (nombre, texto) => {
      const campo = form.elements[nombre];
      const error = form.querySelector(`[data-error="${nombre}"]`);
      if (!campo || !error) return;
      (campo.length && !campo.tagName ? campo[0] : campo).setAttribute('aria-invalid', texto ? 'true' : 'false');
      error.textContent = texto || '';
      error.hidden = !texto;
    };
    const limpiar = () => form.querySelectorAll('[data-error]').forEach((e) => marcar(e.dataset.error, ''));

    const validar = () => {
      const f = form.elements;
      const errores = {};
      if (f.nombre.value.trim().length < 2) errores.nombre = 'Escribe tu nombre.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.correo.value.trim())) errores.correo = 'Escribe un correo válido, por ejemplo nombre@gmail.com.';
      if (f.telefono.value.trim() && f.telefono.value.replace(/\D/g, '').length < 6) errores.telefono = 'Revisa el número.';
      if (!f.motivo.value) errores.motivo = 'Elige el motivo de tu mensaje.';
      const edad = f.edad ? f.edad.value.trim() : '';
      if (edad && (!/^\d{1,2}$/.test(edad) || Number(edad) < 3)) errores.edad = 'Escribe la edad en años, por ejemplo 12.';
      if (f.mensaje.value.trim().length < 10) errores.mensaje = 'Cuéntanos un poco más (al menos 10 caracteres).';
      if (!f.declaracion.checked) errores.declaracion = 'Para escribirnos debes ser mayor de edad, o escribir como madre, padre o tutor.';
      if (!f.privacidad.checked) errores.privacidad = 'Necesitamos tu autorización para usar tus datos y responderte.';
      return errores;
    };

    form.addEventListener('input', (e) => { if (e.target.name) marcar(e.target.name, ''); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      limpiar();
      const errores = validar();
      if (Object.keys(errores).length) {
        Object.entries(errores).forEach(([n, t]) => marcar(n, t));
        avisar('Revisa los campos marcados.', 'error');
        form.querySelector('[aria-invalid="true"]')?.focus();
        return;
      }
      const datos = new FormData(form);
      datos.set('tiempo', String(Date.now() - inicio));
      enviando = true;
      actualizarBoton();
      avisar('Enviando…', 'enviando');
      try {
        // getAttribute: form.action devolvería el campo oculto llamado "action"
        const r = await fetch(form.getAttribute('action'), { method: 'POST', body: datos, headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        const j = await r.json();
        if (j.ok) {
          form.reset();
          avisar(j.mensaje, 'ok');
          estado.focus();
        } else {
          Object.entries(j.errores || {}).forEach(([n, t]) => marcar(n, t));
          avisar(j.mensaje || 'No pudimos enviar tu mensaje.', 'error');
        }
      } catch {
        avisar('No pudimos enviar tu mensaje. Revisa tu conexión o escríbenos por WhatsApp al 972 265 156.', 'error');
      } finally {
        enviando = false;
        actualizarBoton();
      }
    });
  }

  /* ---------- Índice de las páginas legales (a partir de sus títulos) ---------- */
  function configurarIndice() {
    const indice = document.querySelector('[data-indice]');
    if (!indice) return;
    const titulos = [...document.querySelectorAll('.legal__bloque h2')];
    if (!titulos.length) return;
    const lista = document.createElement('ol');
    titulos.forEach((h, n) => {
      if (!h.id) h.id = `seccion-${n + 1}`;
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${h.id}`;
      a.textContent = h.textContent.replace(/^\d+\.\s*/, '');
      li.append(a);
      lista.append(li);
    });
    indice.append(lista);
    const enlaces = [...lista.querySelectorAll('a')];
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => {
        if (!en.isIntersecting) return;
        enlaces.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === `#${en.target.id}`));
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    titulos.forEach((h) => observador.observe(h));
  }

  /* ---------- Inicio ---------- */
  window.razaCookies = { permitido, abrir: () => abrir(true, true), estado: () => actual };
  configurarMapas();
  configurarFormulario();
  configurarIndice();
  if (actual) aplicar(actual);
  else if (!SOLO_INFORMA) abrir(false, false);   // primera visita: se pide la elección (sin bloquear la página)
})();
