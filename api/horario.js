const ZONAS = [
  { flag: "🇯🇵", zona: "Asia/Tokyo" },
  { flag: "🇪🇸", zona: "Europe/Madrid" },
  { flag: "🇦🇷", zona: "America/Argentina/Buenos_Aires" },
  { flag: "🇨🇱", zona: "America/Santiago" },  
  { flag: "🇺🇾", zona: "America/Montevideo" },
  { flag: "🇻🇪", zona: "America/Caracas" },
  { flag: "🇨🇴", zona: "America/Bogota" },
  { flag: "🇵🇪", zona: "America/Lima" },
  { flag: "🇪🇨", zona: "America/Guayaquil" },
  { flag: "🇨🇷", zona: "America/Costa_Rica" },
  { flag: "🇲🇽", zona: "America/Mexico_City" },
  { flag: "🇺🇸", zona: "America/New_York" },
];

export default function handler(req, res) {
  const { hora } = req.query;
  const match = (hora ?? "").match(/^(?:(\d{1,2})\s+)?(\d{1,2}):(\d{2})$/);
  if (!match) return res.json({ mensaje: "⚠️ Usa: !horario 14:00 o !horario 13 14:00" });

  const diaParam = match[1] ? parseInt(match[1]) : null;
  const h = parseInt(match[2]);
  const m = parseInt(match[3]);

  const ahora = new Date();
  const jstAhora = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(ahora);
  const [jstAnio, jstMes, jstDiaHoy] = jstAhora.split("-").map(Number);

  let diaFinal, mesFinal, anioFinal;
  if (diaParam === null) {
    diaFinal = jstDiaHoy; mesFinal = jstMes; anioFinal = jstAnio;
  } else if (diaParam >= jstDiaHoy) {
    diaFinal = diaParam; mesFinal = jstMes; anioFinal = jstAnio;
  } else {
    diaFinal = diaParam;
    mesFinal = jstMes === 12 ? 1 : jstMes + 1;
    anioFinal = jstMes === 12 ? jstAnio + 1 : jstAnio;
  }

  const fechaStr = `${anioFinal}-${String(mesFinal).padStart(2,"0")}-${String(diaFinal).padStart(2,"0")}`;
  const baseLocal = new Date(`${fechaStr}T${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:00`);
  const streamUtc = new Date(baseLocal.getTime() - 9 * 60 * 60 * 1000);

  let etiqueta;
  if (diaParam === null || diaFinal === jstDiaHoy) {
    etiqueta = `HOY (${diaFinal}/${mesFinal})`;
  } else if (diaFinal === jstDiaHoy + 1 || (jstDiaHoy >= 28 && diaFinal === 1)) {
    etiqueta = `MAÑANA (${diaFinal}/${mesFinal})`;
  } else {
    etiqueta = `${diaFinal}/${mesFinal}`;
  }

  // Calcular hora y día para cada zona
  const datos = ZONAS.map(({ flag, zona }) => {
    const horaLocal = new Intl.DateTimeFormat("es-CL", {
      timeZone: zona, hour: "2-digit", minute: "2-digit", hour12: false
    }).format(streamUtc);
    const diaLocal = parseInt(new Intl.DateTimeFormat("en-CA", {
      timeZone: zona, day: "numeric"
    }).format(streamUtc));
    const mesLocal = parseInt(new Intl.DateTimeFormat("en-CA", {
      timeZone: zona, month: "numeric"
    }).format(streamUtc));
    const disDif = diaLocal !== diaFinal || mesLocal !== mesFinal;
    // Clave de agrupación: hora + si cambió de día
    const clave = `${disDif ? diaLocal+"/"+mesLocal+"_" : ""}${horaLocal}`;
    return { flag, horaLocal, diaLocal, mesLocal, disDif, clave };
  });

  // Japón siempre va primero y solo
  const japón = datos[0];
  const resto = datos.slice(1);

  // Agrupar por clave manteniendo el orden de primera aparición
  const grupos = [];
  const visto = {};
  resto.forEach(d => {
    if (!visto[d.clave]) {
      visto[d.clave] = { flags: [], horaLocal: d.horaLocal, diaLocal: d.diaLocal, mesLocal: d.mesLocal, disDif: d.disDif };
      grupos.push(visto[d.clave]);
    }
    visto[d.clave].flags.push(d.flag);
  });

  const partes = [
    `${japón.flag} ${japón.horaLocal}`,
    ...grupos.map(g =>
      g.disDif
        ? `${g.flags.join("")} (${g.diaLocal}/${g.mesLocal}) ${g.horaLocal}`
        : `${g.flags.join("")} ${g.horaLocal}`
    )
  ];

  res.json({ mensaje: `🔴 DIRECTO ${etiqueta} ${partes.join(" | ")}` });
}
