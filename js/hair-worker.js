// Sochni fon oqimida o‘stiradi (sahifa qotmasin). model3d.js bilan xabar almashadi.
import { scalpFrom, groom, fieldSampler, sdfSampler } from './hair.js';
let S = null;
onmessage = (e) => {
  const m = e.data;
  if (m.init) { S = scalpFrom({ attributes: { position: { array: m.p }, normal: { array: m.n } } }, fieldSampler(m.field), sdfSampler(m.sdf)); return; }
  try {
    const g = groom(S, m.key, { density: m.density });
    postMessage({ id: m.id, g }, [g.pos.buffer, g.tan.buffer, g.info.buffer, g.index.buffer]);
  } catch (err) { postMessage({ id: m.id, error: String(err) }); }
};
