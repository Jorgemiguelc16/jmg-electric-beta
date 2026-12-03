/* ADMINISTRACIÓN · NUEVA CUENTA Y EXPORTAR A EXCEL (solo el administrador)
   Sigue a js/cuenta/admin-panel.js. */
/* ---------- Nueva cuenta ---------- */
const admClaveAzar = () => {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789",
    r = crypto.getRandomValues(new Uint8Array(10));
  return [...r].map(n => a[n % a.length]).join("");
};
function admNueva(aviso, prev = {}) {
  confirmar(
    "Nueva cuenta",
    (aviso ? `<p class="acc-msg bad">${esc(aviso)}</p>` : "") +
      `<p>La cuenta queda aprobada al instante. Entregue a la persona su correo y la contraseña; luego ella puede cambiarla en el menú de su cuenta.</p><div class="acc-form adm-nueva"><label>Nombre completo<input id="anNom" value="${esc(prev.nom || "")}" autocomplete="off"></label><label>Correo electrónico<input type="email" id="anCor" value="${esc(prev.cor || "")}" autocomplete="off"></label><label>Contraseña inicial<span class="adm-gen"><input type="password" id="anCla" value="${esc(prev.cla || "")}" autocomplete="new-password" minlength="6"><button type="button" class="btn sm sec" data-angen>Generar</button></span></label><div class="acc-2"><label>Uso<select id="anUso">${USOS_CUENTA.map(u => `<option${u === prev.uso ? " selected" : ""}>${esc(u)}</option>`).join("")}</select></label><label>Vigencia<select id="anVig">${VIGENCIAS.map(([k, t]) => `<option value="${k}"${k === (prev.vig ?? "") ? " selected" : ""}>${t}</option>`).join("")}</select></label></div></div>`,
    "Crear cuenta",
    ok => {
      if (!ok) return;
      const d = {
        nom: $("anNom").value.trim(),
        cor: $("anCor").value.trim().toLowerCase(),
        cla: $("anCla").value,
        uso: $("anUso").value,
        vig: $("anVig").value
      };
      if (!d.nom) return admNueva("Escriba el nombre.", d);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.cor)) return admNueva("Escriba un correo válido.", d);
      if (d.cla.length < 6) return admNueva("La contraseña debe tener al menos 6 caracteres.", d);
      admCrear(d);
    },
    "Administración"
  );
  setTimeout(() => {
    ponerOjos($("cfmTxt"));
    $("anNom").focus();
  }, 40);
}
$("cfmTxt").addEventListener("click", e => {
  if (!e.target.closest("[data-angen]")) return;
  const i = $("anCla");
  i.value = admClaveAzar();
  if (i.type === "password") i.nextSibling.click();
});
async function admCrear(d) {
  toast("Creando la cuenta…");
  let app2;
  try {
    // Segunda instancia: crear la cuenta no cambia la sesión del administrador
    app2 = firebase.apps.find(a => a.name === "altas") || firebase.initializeApp(FB_CONFIG, "altas");
    await app2.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
    const cr = await app2.auth().createUserWithEmailAndPassword(d.cor, d.cla),
      uid = cr.user.uid;
    await app2.auth().signOut();
    const v = d.vig;
    await admRef(uid).set({
      nombre: d.nom,
      correo: d.cor,
      uso: d.uso,
      estado: "aprobado",
      vigencia: v,
      vence: v ? firebase.firestore.Timestamp.fromDate(admVence(Date.now(), v)) : null,
      creado: firebase.firestore.FieldValue.serverTimestamp(),
      revisado: firebase.firestore.FieldValue.serverTimestamp(),
      creadoPor: "admin"
    });
    confirmar(
      "Cuenta creada",
      `<p>Entregue estos datos a <b>${esc(d.nom)}</b>. Por seguridad, la contraseña no se vuelve a mostrar.</p><div class="adm-datos"><div><span>Página</span><b>${esc(location.origin + location.pathname)}</b></div><div><span>Correo</span><b>${esc(d.cor)}</b></div><div><span>Contraseña</span><b>${esc(d.cla)}</b></div></div>`,
      "Copiar los datos",
      ok => {
        if (ok && navigator.clipboard)
          navigator.clipboard
            .writeText(
              `JMG-ELECTRIC\nPágina: ${location.origin + location.pathname}\nCorreo: ${d.cor}\nContraseña: ${d.cla}\n(Puede cambiar la contraseña en el menú de su cuenta.)`
            )
            .then(() => toast("Datos copiados."));
      },
      "Administración"
    );
  } catch (err) {
    if (app2)
      try {
        await app2.auth().signOut();
      } catch (_) {}
    const c = (err && err.code) || "";
    admNueva(
      c === "auth/email-already-in-use"
        ? "Ya existe una cuenta con ese correo: búsquela en la lista (si no figura, la persona puede solicitarla desde la pantalla de ingreso)."
        : c === "auth/invalid-email"
          ? "El correo no es válido."
          : c === "auth/weak-password"
            ? "La contraseña debe tener al menos 6 caracteres."
            : c === "permission-denied"
              ? "La cuenta se creó, pero Firebase no dejó guardar su ficha: falta pegar las reglas nuevas de Firestore."
              : "No se pudo crear la cuenta" + (c ? ` (${c})` : "") + ".",
      d
    );
  }
}

/* ---------- Exportar a Excel ---------- */
async function admExcel() {
  const F = admFilas(),
    fila = x => [
      x.nombre || "",
      x.correo || "",
      x.uso || "",
      admMs(x.creado) ? new Date(admMs(x.creado)) : "",
      (ADM_ESTADOS[admEstado(x)] || [admEstado(x)])[0],
      (VIGENCIAS.find(v => v[0] === (x.vigencia || "")) || ["", ""])[1],
      admMs(x.vence) ? new Date(admMs(x.vence)) : "",
      admMs(x.ultimo) ? new Date(admMs(x.ultimo)) : "",
      x.notas || ""
    ],
    cab = ["Nombre", "Correo", "Uso", "Solicitud", "Estado", "Vigencia", "Vence", "Último ingreso", "Notas"],
    nombre = `JMG-ELECTRIC - Cuentas - ${new Date().toISOString().slice(0, 10)}.xlsx`;
  if (typeof ExcelJS === "undefined") return toast("No se cargó la librería de Excel. Verifique la conexión.");
  const wb = new ExcelJS.Workbook(),
    ws = wb.addWorksheet("Cuentas", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.addRow(cab);
  F.forEach(x => ws.addRow(fila(x)));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14304F" } };
  [26, 32, 24, 13, 14, 12, 13, 16, 40].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  [4, 7, 8].forEach(c => (ws.getColumn(c).numFmt = "dd/mm/yyyy"));
  ws.autoFilter = { from: "A1", to: "I1" };
  const blob = new Blob([await wb.xlsx.writeBuffer()], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  try {
    if (typeof downloads !== "undefined" && downloads) await downloads.save({ filename: nombre, data: blob });
    else descargarLocal(blob, nombre);
  } catch (e) {}
}
