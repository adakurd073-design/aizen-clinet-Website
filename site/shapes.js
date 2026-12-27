// Builds the shapes of an outfit in the background, for figure.js.
import { build } from './models.js';

onmessage = ({ data: { ids, time, eye, spare } }) => {
  const parts = [], lists = [];
  let quads = 0;
  build(ids, time, ...eye, (texture, mode, data, color, vertices) => {
    parts.push({ texture, mode, from: quads, quads: vertices / 4 }); lists.push([data, color, vertices]); quads += vertices / 4;
  });
  // One block: first 5 numbers for each corner, then the colors
  const size = quads * 96, buffer = spare?.byteLength >= size ? spare : new ArrayBuffer(size + 9600);
  const data = new Float32Array(buffer, 0, quads * 20), color = new Int32Array(buffer, quads * 80, quads * 4);
  lists.forEach(([d, c, n], i) => { data.set(d.subarray(0, n * 5), parts[i].from * 20); color.set(c.subarray(0, n), parts[i].from * 4); });
  postMessage({ ids, parts, quads, buffer }, [buffer]);
};
