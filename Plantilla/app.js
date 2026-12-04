document.addEventListener("DOMContentLoaded", async () => {
  const filtros = {
    publico: "todos",
    modalidad: "todas",
  };

  let especialidadesData = [];
  let psicologosData = [];

  function parsearCSV(texto) {
  const lineas = texto
    .trim()
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lineas.length < 2) return [];

  const splitLineaCSV = (linea) => {
    const resultado = [];
    let actual = "";
    let dentroComillas = false;

    for (let i = 0; i < linea.length; i++) {
      const ch = linea[i];
      if (ch === '"') {
        dentroComillas = !dentroComillas;
      } else if (ch === "," && !dentroComillas) {
        resultado.push(actual.trim());
        actual = "";
      } else {
        actual += ch;
      }
    }
    resultado.push(actual.trim());
    return resultado;
  };

  const headers = splitLineaCSV(lineas[0]);
  return lineas.slice(1).map((linea) => {
    const cols = splitLineaCSV(linea);
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = cols[i] ?? "";
    });
    return obj;
  });
}
  async function leerCSV(ruta) {
    const res = await fetch(ruta);
    if (!res.ok) throw new Error(`No se pudo cargar ${ruta}`);
    return parsearCSV(await res.text());
  }

  function renderBadges(modalidadStr) {
    return (modalidadStr || "")
      .toLowerCase()
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map((m) => {
        const cls = m === "presencial" ? "mod p" : "mod";
        const label = m.charAt(0).toUpperCase() + m.slice(1);
        return `<span class="${cls}">${label}</span>`;
      })
      .join("");
  }

  function crearTarjetaEspecialidad(e) {
    const titulo = e.nombre || e.titulo || e.especialidad || "Especialidad";
    return `
      <article class="card">
        <div class="s">${e.publico || "General"}</div>
        <h3>${titulo}</h3>
        <p>${e.resumen || ""}</p>
        <div class="card-meta">${renderBadges(e.modalidad)}</div>
        <div class="card-actions">
          <a class="btn o" href="index.html#cita">Reservar cita</a>
        </div>
      </article>
    `;
  }

  function crearTarjetaPsicologo(p) {
    return `
      <article class="card">
        <div class="s">${p.especialidad || p.area || "Psicología"}</div>
        <h3>${p.nombre || "Especialista"}</h3>
        <p>${p.resumen || p.bio || "Atención psicológica profesional y confidencial."}</p>
        <div class="card-meta">
          ${renderBadges(p.modalidad)}
          ${p.colegiatura ? `<span class="mod">${p.colegiatura}</span>` : ""}
        </div>
        <div class="card-actions">
          <a class="btn o" href="index.html#cita">Reservar cita</a>
        </div>
      </article>
    `;
  }

  function renderEspecialidades() {
    const cont = document.getElementById("lista-especialidades");
    const empty = document.getElementById("sin-especialidades");
    if (!cont) return;

    const lista = especialidadesData.filter((e) => {
      const pub = (e.publico || "").toLowerCase();
      const mods = (e.modalidad || "").toLowerCase().split(/[\s,;]+/);
      const okPub = filtros.publico === "todos" || pub === filtros.publico;
      const okMod = filtros.modalidad === "todas" || mods.includes(filtros.modalidad);
      return okPub && okMod;
    });

    cont.innerHTML = lista.map(crearTarjetaEspecialidad).join("");
    if (empty) empty.style.display = lista.length === 0 ? "block" : "none";
  }

  function renderPsicologos() {
    const cont = document.getElementById("lista-psicologos");
    const empty = document.getElementById("sin-psicologos");
    if (!cont) return;

    const lista = psicologosData.filter((p) => {
      const mods = (p.modalidad || "").toLowerCase().split(/[\s,;]+/);
      return filtros.modalidad === "todas" || mods.includes(filtros.modalidad);
    });

    cont.innerHTML = lista.map(crearTarjetaPsicologo).join("");
    if (empty) empty.style.display = lista.length === 0 ? "block" : "none";
  }

  function renderIndexVistas() {
    const idxEsp = document.getElementById("index-especialidades");
    const sinIdxEsp = document.getElementById("sin-index-especialidades");
    if (idxEsp) {
      const muestraEsp = especialidadesData.slice(0, 3);
      idxEsp.innerHTML = muestraEsp.map(crearTarjetaEspecialidad).join("");
      if (sinIdxEsp) sinIdxEsp.style.display = muestraEsp.length === 0 ? "block" : "none";
    }

    const idxPsi = document.getElementById("index-psicologos");
    const sinIdxPsi = document.getElementById("sin-index-psicologos");
    if (idxPsi) {
      const muestraPsi = psicologosData.slice(0, 4);
      idxPsi.innerHTML = muestraPsi.map(crearTarjetaPsicologo).join("");
      if (sinIdxPsi) sinIdxPsi.style.display = muestraPsi.length === 0 ? "block" : "none";
    }

    const countEsp = document.getElementById("count-especialidades");
    const countPsi = document.getElementById("count-psicologos");
    if (countEsp) countEsp.textContent = especialidadesData.length;
    if (countPsi) countPsi.textContent = psicologosData.length;

    const selEsp = document.getElementById("select-especialidad");
    if (selEsp) {
      selEsp.innerHTML =
        '<option value="">Selecciona una especialidad</option>' +
        especialidadesData
          .map((e) => {
            const val = e.nombre || e.titulo || e.especialidad || "";
            return `<option value="${val}">${val}</option>`;
          })
          .join("");
    }

    const selPsi = document.getElementById("select-psicologo");
    if (selPsi) {
      selPsi.innerHTML =
        '<option value="">Selecciona un psicólogo</option>' +
        psicologosData
          .map((p) => `<option value="${p.nombre || ""}">${p.nombre || ""}</option>`)
          .join("");
    }
  }

  try {
    const [esp, psi] = await Promise.all([
      leerCSV("data/especialidades.csv"),
      leerCSV("data/psicologos.csv"),
    ]);
    especialidadesData = esp;
    psicologosData = psi;

    renderIndexVistas();
    renderEspecialidades();
    renderPsicologos();
  } catch (err) {
    console.error("Error cargando datasets CSV:", err);
  }

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const group = chip.dataset.group;
      const val = chip.dataset.val;

      document
        .querySelectorAll(`.chip[data-group="${group}"]`)
        .forEach((btn) => btn.setAttribute("aria-pressed", "false"));

      chip.setAttribute("aria-pressed", "true");
      filtros[group] = val;

      renderEspecialidades();
      renderPsicologos();
    });
  });

  const form = document.getElementById("form-cita");
  const errBox = document.getElementById("form-error");
  const okBox = document.getElementById("ok");

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      errBox.style.display = "none";
      okBox.style.display = "none";

      const nombre = document.getElementById("nombre").value.trim();
      const correo = document.getElementById("correo").value.trim();
      const espVal = document.getElementById("select-especialidad").value;
      const psiVal = document.getElementById("select-psicologo").value;
      const privacidad = document.getElementById("privacidad").checked;

      if (nombre.length < 3) {
        mostrarError("Ingresa tu nombre completo.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        mostrarError("Ingresa un correo electrónico válido.");
        return;
      }
      if (!espVal || !psiVal) {
        mostrarError("Selecciona una especialidad y un psicólogo.");
        return;
      }
      if (!privacidad) {
        mostrarError("Debes aceptar la política de privacidad.");
        return;
      }

      okBox.textContent = `Solicitud registrada para ${nombre}: ${espVal} con ${psiVal}.`;
      okBox.style.display = "block";
      form.reset();
    });
  }

  function mostrarError(msg) {
    errBox.textContent = msg;
    errBox.style.display = "block";
  }
});