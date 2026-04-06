const ZONAS = [
  { flag: "🇯🇵", zona: "Asia/Tokyo" },
  { flag: "🇪🇸", zona: "Europe/Madrid" },
  { flag: "🇦🇷", zona: "America/Argentina/Buenos_Aires" },
  { flag: "🇨🇱", zona: "America/Santiago" },
  { flag: "🇨🇴", zona: "America/Bogota" },
  { flag: "🇵🇪", zona: "America/Lima" },
  { flag: "🇲🇽", zona: "America/Mexico_City" },
];

export default function handler(req, res) {
  const { hora } = req.query;
  const match = (hora ?? "").match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return res.json({ mensaje: "⚠️ Usa: !horario 11:00" });

  const h = parseInt(match[1]), m = parseInt(match[2]);
  const hoy = new Date();

  const jstFecha = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(hoy);

  const jstDia = new Intl.DateTimeFormat("es-CL", {
    timeZone: "Asia/Tokyo", day: "numeric", month: "numeric"
  }).format(hoy);

  const baseLocal = new Date(
    `${jstFecha}T${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:00`
  );
  const streamUtc = new Date(baseLocal.getTime() - 9 * 60 * 60 * 1000);

  const jstStreamDia = parseInt(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo", day: "numeric"
  }).format(streamUtc));

  const partes = ZONAS.map(({ flag, zona }, i) => {
    const horaLocal = new Intl.DateTimeFormat("es-CL", {
      timeZone: zona, hour: "2-digit", minute: "2-digit", hour12: false
    }).format(streamUtc);

    if (i === 0) return `${flag} ${horaLocal}`;

    const diaLocal = new Intl.DateTimeFormat("es-CL", {
      timeZone: zona, day: "numeric", month: "numeric"
    }).format(streamUtc);

    const diaLocalNum = parseInt(diaLocal.split("/")[0]);
    return diaLocalNum !== jstStreamDia
      ? `${flag} (${diaLocal}) ${horaLocal}`
      : `${flag} ${horaLocal}`;
  });

  res.json({ mensaje: `🔴 DIRECTO HOY (${jstDia}) ${partes.join(" | ")}` });
}
