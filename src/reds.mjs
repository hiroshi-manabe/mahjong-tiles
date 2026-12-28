// Match the red of 中 in a front view. These are the unlit sRGB paint
// colors. The engraved version also receives a tinted shadow and glare.
export const red = '#9C292E';
export const redShadow = '#3B0610';

// The shadow and reflection occupy different fractions of a brush stroke,
// petal, stalk, and small dot. Calibrate each shape's base paint so the
// finished stroke averages the same red, including on the dotted fives.
const letters = '#D82F31';
const plum = '#BE2023';
const tall = '#B0181C', short = '#B11A1D';
const paints = {
  '7z':'#D52B2D',
  '1p':'#BB171B', '3p':plum, '5p':plum, '0p':plum,
  '6p':'#BE1E21', '7p':'#BE1D20', '9p':'#BE1B1F',
  '1s':'#AE0C10', '5s':tall, '0s':tall, '7s':short, '9s':short
};
const dots = {m:'#D31D1F', p:'#C32E31', s:'#B7292D'};

export function engravedReds(code, face) {
  if (!face.includes(red)) return face;
  const suit = code[1];
  const paint = suit==='m' ? letters : paints[code.slice(0,2)];
  if (!paint) throw Error('Missing engraved red for '+code);
  return face.replace(/<[^>]+>/g, tag => {
    if (!tag.includes(red)) return tag;
    const part = tag.match(/data-part="([^"]+)"/)?.[1];
    const color = part==='red-dot' ? dots[suit]
      : part==='numeral' ? '#D32629'
      : part==='rim' ? '#BC1D20'
      : part==='train' ? '#B11B1F'
      : paint;
    return tag.replace(red, color);
  });
}
