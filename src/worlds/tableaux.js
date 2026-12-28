// Local units: one display case wide, front +Z. Extra rings and small
// components only appear when they cover enough pixels to resolve.
const ink = 0x172036,
  silver = 0xbdd2dc,
  gold = 0xf8bd6b,
  ice = 0x86faff,
  red = 0xff3457
const tau = 2 * Math.PI
export function tableau(id, p, rod, c) {
  const box = (...a) => p('box', ...a),
    orb = (...a) => p('sphere', ...a)
  const glow = (...a) => p('+sphere', ...a),
    ring = (...a) => p('+ring', ...a)
  function radial(count, r, fn) {
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count
      fn(Math.sin(a) * r, Math.cos(a) * r, a, i)
    }
  }
  function tower(x, y, z, w, h, color) {
    box(color, x, y + h / 2, z, w, h, w)
    box(ink, x, y + h, z, w * 1.12, 0.025, w * 1.12)
    for (let j = 0.04; j < h - 0.02; j += 0.063)
      p('+box', gold, x, y + j, z, w * 1.02, 0.012, w * 1.02, 0, 0, 0, 2)
  }
  function pine(x, y, z, s, f) {
    p('tube', ink, x, y + s * 0.3, z, s * 0.1, s * 0.6, s * 0.1)
    for (let j = 0; j < 3; j++)
      p(
        'cone',
        j === 2 ? 0x85e7bc : f,
        x,
        y + s * (0.42 + 0.21 * j),
        z,
        s * (0.56 - j * 0.1),
        s * 0.54,
        s * (0.56 - j * 0.1),
      )
  }
  function book(x, y, z, w, h, a) {
    box(ink, x, y, z, w, h, 0.04, 0, 0, a)
    box(silver, x, y, z + 0.021, w * 0.91, h * 0.91, 0.014, 0, 0, a)
    for (let j = -3; j <= 3; j++) {
      const v = j * h * 0.095
      p(
        '+box',
        j === 2 ? red : 0x50718b,
        x - v * Math.sin(a),
        y + v * Math.cos(a),
        z + 0.031,
        w * (j === 2 ? 0.39 : 0.69),
        0.009,
        0.005,
        0,
        0,
        a,
        2,
      )
    }
  }
  function mask(x, y, z, w) {
    orb(silver, x, y, z, w, w * 1.08, w * 0.76)
    box(silver, x, y - w * 0.45, z, w * 0.61, w * 0.44, w * 0.48)
    for (let k of [-1, 1]) orb(ink, x + k * w * 0.18, y, z + w * 0.32, w * 0.25, w * 0.29, w * 0.16)
    for (let i = -2; i <= 2; i++)
      box(ink, x + i * w * 0.1, y - w * 0.59, z + w * 0.24, 0.012, w * 0.16, 0.014)
  }
  switch (id) {
    case '114-98': {
      // A gold and glass stud at the intersection of the two gilt rails.
      p('+box', gold, 0, 0, 0, 0.64, 0.64, 0.14, 0, 0, Math.PI / 4)
      p('box', ink, 0, 0, 0.08, 0.48, 0.48, 0.12, 0, 0, Math.PI / 4)
      glow(ice, 0, 0, 0.18, 0.24)
      break
    }
    case '220-242': {
      // A typewriter with a manuscript in the same violet as SCP-3812.
      box(ink, 0, -0.19, 0, 0.82, 0.25, 0.56)
      box(0x58436e, 0, -0.04, -0.16, 0.86, 0.21, 0.26)
      p('+box', 0xd5b3ff, 0, 0.23, -0.16, 0.52, 0.47, 0.028, -0.18)
      for (let i = 0; i < 4; i++)
        box(ink, -0.02, 0.39 - i * 0.066, -0.11 + i * 0.012, i === 3 ? 0.21 : 0.37, 0.018, 0.012)
      rod(gold, [-0.46, 0.065, -0.06], [0.46, 0.065, -0.06], 0.062, true)
      for (let row = 0; row < 3; row++)
        for (let col = -3; col <= 3; col++)
          p('+tube', silver, col * 0.096, -0.073 + row * 0.03, 0.21 - row * 0.086, 0.064, 0.044, 0.064)
      box(gold, 0, -0.12, 0.29, 0.43, 0.035, 0.06)
      break
    }
    case '3812': {
      const violet = 0xd66dff
      glow(violet, 0, 0.207, 0, 0.122)
      p('+rock', violet, 0, 0.06, 0, 0.165, 0.25, 0.12, 0, 0, -0.17)
      for (const k of [-1, 1]) {
        rod(violet, [0, 0.1, 0], [k * 0.19, 0.09, 0], 0.055, true)
        rod(violet, [k * 0.19, 0.09, 0], [k * 0.34, 0.21, 0], 0.039, true)
      }
      rod(violet, [0, 0, 0], [0.033, -0.36, 0], 0.061, true)
      rod(violet, [0, 0, 0], [-0.145, -0.14, 0.03], 0.069, true)
      rod(violet, [-0.145, -0.14, 0.03], [-0.11, -0.25, 0.03], 0.041, true)
      break
    }
    case '184-274': {
      glow(ice, 0, 0, 0, 0.24)
      for (let i = 0; i < 3; i++) {
        ring(i === 1 ? gold : ice, 0, 0, 0, 0.84, 0.95, 0, (i * Math.PI) / 3)
        glow(gold, Math.cos((i * tau) / 3) * 0.42, Math.sin((i * tau) / 3) * 0.42, 0, 0.09)
      }
      break
    }
    case '423':
    case '3143':
    case '4028':
    case '2747':
    case '4485':
    case '3999':
    case '150-106':
    case '161-207':
    case '165-300':
    case '5875': {
      book(-0.155, 0, 0, 0.4, 0.55, 0.17)
      book(0.16, 0.035, 0.06, 0.4, 0.56, -0.12)
      if (id === '3143') {
        p('tube', ink, 0, 0.17, 0.19, 0.48, 0.05, 0.34)
        p('tube', ink, 0, 0.265, 0.19, 0.31, 0.18, 0.25)
        p('tube', silver, 0, 0.215, 0.19, 0.317, 0.034, 0.26)
      } else if (id === '4028') {
        rod(gold, [-0.24, -0.39, 0.16], [0.24, 0.39, 0.16], 0.03)
        p('cone', silver, 0.24, 0.39, 0.16, 0.072, 0.18, 0.072, 0, 0, -0.55)
        orb(0x956346, 0, -0.03, 0.21, 0.34, 0.34, 0.1)
        ring(gold, 0, -0.03, 0.26, 0.33)
      } else if (id === '2747' || id === '3999') {
        orb(0x03030b, 0, 0, 0.184, 0.45)
        radial(7, 0.28, (x, y, a) => p('cone', ink, x, y, 0.18, 0.087, 0.31, 0.09, 0, 0, -a))
      } else if (id === '423') {
        glow(ink, 0, 0.12, 0.15, 0.105)
        rod(ink, [0, 0.09, 0.15], [0, -0.09, 0.15], 0.06)
        for (const k of [-1, 1]) {
          rod(ink, [0, 0.03, 0.15], [k * 0.13, 0.12, 0.15], 0.034)
          rod(ink, [0, -0.08, 0.15], [k * 0.073, -0.22, 0.15], 0.038)
        }
      } else rod(gold, [-0.27, -0.31, 0.11], [0.31, 0.32, 0.13], 0.043)
      break
    }
    case '3333': {
      for (let j = 0; j < 3; j++) {
        const y = -0.28 + j * 0.265
        box(0x622e28, 0, y, 0, 0.36, 0.1, 0.32)
        box(ink, 0, y + 0.061, 0, 0.43, 0.029, 0.38)
        for (let i = -1; i <= 1; i++) p('+box', gold, i * 0.11, y, 0, 0.095, 0.058, 0.33)
        for (let k of [-1, 1])
          for (let l of [-1, 1])
            rod(silver, [k * 0.17, y - 0.195, l * 0.13], [k * 0.128, y, l * 0.1], 0.019)
      }
      p('cone', red, 0, 0.39, 0, 0.57, 0.19, 0.54)
      break
    }
    case '354':
    case '4971':
    case '4000':
    case '380-1124':
    case '3989-a':
    case '4935':
    case '6800': {
      const pool = id === '354',
        bone = id === '3989-a'
      p('rock', 0x244451, 0, -0.265, 0, 0.97, 0.32, 0.86)
      p('+tube', pool ? 0xe30d30 : bone ? 0xb46362 : 0x1ca08c, 0, -0.154, 0, 0.69, 0.032, 0.69)
      radial(10, 0.33, (x, z, a, i) => {
        if (z > 0.17) return
        if (bone) {
          rod(silver, [x, -0.17, z], [x * 1.25, 0.19, z], 0.028)
          orb(silver, x * 1.25, 0.19, z, 0.077)
        } else pine(x, -0.15, z, 0.28 + 0.26 * Math.cos(i * 3) ** 2, id === '6800' ? silver : 0x246858)
      })
      if (pool)
        for (let i = 1; i <= 3; i++) ring(red, 0, -0.13, 0, i * 0.154, i * 0.154, i * 0.154, 1.57)
      if (id === '4971')
        for (let j = 0; j < 3; j++)
          rod(
            ice,
            [Math.sin((j * tau) / 3) * 0.34, -Math.cos((j * tau) / 3) * 0.34, 0.22],
            [Math.sin(((j + 1) * tau) / 3) * 0.34, -Math.cos(((j + 1) * tau) / 3) * 0.34, 0.22],
            0.025,
            true,
          )
      break
    }
    case '093':
    case '1764':
    case '3412':
    case '3458': {
      const scarlet = id === '093'
      if (!scarlet) box(ink, 0, 0, -0.11, 0.74, 0.78, 0.16)
      p('tube', scarlet ? 0x9d1523 : 0x456284, 0, 0, 0, 0.7, 0.12, 0.7, 1.57)
      for (const r of [0.17, 0.53, 0.65]) ring(scarlet ? 0xff6744 : ice, 0, 0, 0.065, r)
      radial(8, 0.175, (x, y, a, i) =>
        box(scarlet ? ink : silver, x, y, 0.069, 0.03, i % 2 ? 0.106 : 0.235, 0.02, 0, 0, -a),
      )
      glow(scarlet ? red : ice, 0, 0, 0.085, 0.082)
      break
    }
    case '173': {
      // Containment cell and three simultaneous lines of sight.
      box(0x45505c, 0, -0.29, 0, 0.72, 0.064, 0.69)
      box(0x54647a, 0, 0.01, -0.31, 0.72, 0.57, 0.04)
      box(ink, 0, 0, -0.274, 0.42, 0.49, 0.03)
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.26
        p('tube', gold, x, 0.28, 0.25, 0.104, 0.13, 0.104)
        glow(red, x, 0.216, 0.25, 0.057)
        rod(red, [x, 0.21, 0.25], [0, 0.02, 0], 0.008, true)
      }
      p('rock', 0xc4a68c, 0, -0.088, 0, 0.18, 0.37, 0.16)
      break
    }
    case '2935':
    case '66-2805': {
      mask(0, 0.04, 0, 0.55)
      break
    }
    case '6269':
    case '4785':
    case '4970-a':
    case '3001': {
      box(ink, 0, 0, 0, 0.48, 0.72, 0.32)
      box(0x466485, 0, 0.049, 0.169, 0.43, 0.51, 0.032)
      box(ink, 0, 0.055, 0.191, 0.355, 0.44, 0.023)
      if (id === '6269') {
        for (let k of [-1, 1]) rod(gold, [0, 0.2, 0.219], [k * 0.101, 0.07, 0.224], 0.025)
        for (let i = -1; i <= 1; i++) orb([red, gold, ice][i + 1], i * 0.104, -0.097, 0.235, 0.118)
      } else if (id === '3001') glow(red, 0, 0.046, 0.245, 0.166)
      else for (let j = -2; j <= 2; j++) p('+box', ice, 0, 0.05 + j * 0.054, 0.214, 0.25, 0.012, 0.01)
      for (let j = -1; j <= 1; j++) glow(j === 0 ? red : gold, j * 0.127, -0.254, 0.18, 0.052)
      break
    }
    case '2545':
    case '4823': {
      if (id === '4823') {
        for (let i = -5; i <= 5; i++)
          orb(0xffca39, i * 0.069, i * i * 0.012 - 0.14, 0, 0.155 - 0.003 * i * i)
        rod(0x845325, [0.35, 0.15, 0], [0.39, 0.25, 0], 0.05)
      } else {
        p('tube', 0x885335, 0, -0.05, 0, 0.49, 0.6, 0.49)
        for (let i of [-1, 1]) p('tube', ink, 0, i * 0.2 - 0.05, 0, 0.51, 0.046, 0.51)
        for (let i = 0; i < 14; i++)
          orb(
            [red, 0x58e594, gold][i % 3],
            Math.cos(i * 2.4) * 0.17,
            0.25 + (i % 3) * 0.052,
            Math.sin(i * 2.4) * 0.17,
            0.137,
            0.165,
            0.135,
          )
      }
      break
    }
    case '1762': {
      box(silver, 0, -0.242, 0, 0.46, 0.24, 0.4)
      box(ink, 0, -0.12, 0, 0.42, 0.01, 0.36)
      for (const k of [-1, 1]) box(silver, k * 0.301, -0.06, 0, 0.21, 0.017, 0.39, 0, 0, k * 0.62)
      for (let i = 0; i < 3; i++) {
        const x = [-0.19, 0.196, -0.04][i],
          y = i * 0.175 + 0.013,
          f = [0x51d2ff, 0xff803d, ice][i]
        p('gem', f, x, y, 0, 0.084, 0.063, 0.32, 0.21)
        for (let k of [-1, 1])
          p('cone', f, x + k * 0.076, y + 0.049, 0, 0.091, 0.191, 0.18, 0, 0, -k * 0.87)
        rod(f, [x, y, 0.081], [x + 0.034, y + 0.094, 0.185], 0.029)
      }
      break
    }
    case '5005': {
      orb(0x673499, 0, -0.064, 0, 0.66, 0.46, 0.36)
      p('cone', 0x973ccd, 0.334, -0.06, 0, 0.32, 0.28, 0.18, 0, 0, 1.57)
      glow(gold, -0.21, -0.01, 0.155, 0.063)
      rod(0x973ccd, [-0.25, 0.065, 0], [-0.365, 0.345, 0], 0.029)
      rod(0x973ccd, [-0.365, 0.345, 0], [-0.132, 0.392, 0], 0.021)
      glow(gold, -0.132, 0.392, 0, 0.085)
      for (let i = -2; i <= 2; i++)
        tower(i * 0.052, 0.113, 0, 0.045, 0.053 + 0.06 * Math.cos(i) ** 2, ink)
      break
    }
    case '3008':
    case '4525': {
      const ikea = id === '3008'
      box(ikea ? 0x0948b6 : 0x597853, 0, -0.21, 0, 0.96, 0.19, 0.56)
      box(gold, -0.23, -0.21, 0, 0.043, 0.196, 0.569)
      box(gold, 0, -0.21, 0, 0.968, 0.04, 0.572)
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.175
        box(0xd6ad78, x, -0.046, 0, 0.151, 0.13, 0.27)
        for (let j = 0; j < 3; j++) box(ink, x, j * 0.064 - 0.104, 0, 0.158, 0.014, 0.29)
        rod(silver, [x, -0.12, -0.22], [x, 0.204, -0.22], 0.014)
        p('+box', i % 2 ? gold : ice, x, 0.185, -0.22, 0.13, 0.07, 0.028)
      }
      break
    }
    case '6996': {
      for (const [x, y, r] of [
        [-0.27, -0.02, 0.23],
        [-0.11, -0.1, 0.3],
        [0.1, 0.098, 0.34],
        [0.27, 0.043, 0.2],
        [0.17, -0.158, 0.22],
      ]) {
        orb(0xdf0021, x, y, 0, r)
        glow(0xff4252, x - 0.029, y + 0.04, r * 0.424, 0.046)
      }
      break
    }
    case '845-887':
    case '1477-977': {
      const blood = id === '1477-977'
      const f = blood ? red : gold
      glow(f, 0, 0, 0, 0.539)
      if (!blood) glow(0x060615, 0.084, 0.039, 0.054, 0.525)
      radial(44, 0.349, (x, y, a, i) =>
        p('+box', f, x, y, 0, 0.009, i % 3 ? 0.065 : 0.136, 0.008, 0, 0, -a, 2),
      )
      if (blood) for (let j = 0; j < 3; j++) ring(red, 0, 0, 0, 0.76, 0.76, 0.76, 0.34, j * 1.047)
      break
    }
    case '6600': {
      radial(8, 0.32, (x, y, a, i) => {
        p('rock', i % 2 ? ink : 0x8c687c, x, y, 0, 0.12, 0.12, 0.12)
        rod(i % 3 ? red : silver, [x, y, 0], [x * 0.42, y * 0.42, 0], 0.016, true)
        if (i % 3)
          rod(silver, [x, y, 0], [0.32 * Math.sin(a + 0.785), 0.32 * Math.cos(a + 0.785), 0], 0.009)
      })
      orb(ink, 0, 0, 0, 0.25)
      break
    }
    case '1497-1259': {
      p('cone', 0xab4bcf, 0.17, -0.11, 0, 0.24, 0.8, 0.24, 0, 0, -2.13)
      orb(0x8022bd, -0.15, 0.1, 0, 0.31)
      ring(0xff98fd, -0.18, 0.12, 0.13, 0.24)
      for (const side of [-1, 1]) {
        for (const i of [0, 1]) {
          const elbow = [-0.25 - i * 0.09, 0.1 + side * (0.27 - i * 0.1), 0.06]
          rod(0xbe52d4, [-0.15, 0.1 + side * 0.09, 0], elbow, 0.047)
          rod(0x8022bd, elbow, [-0.46, elbow[1] + 0.05, 0.15], 0.031)
        }
      }
      break
    }
    case '2998': {
      for (let i = 0; i < 3; i++)
        ring(ice, 0, 0.05 + i * 0.112, 0, 0.25 + i * 0.21, 0.25 + i * 0.21, 0.25 + i * 0.21, 1.57)
      p('cone', silver, 0, -0.092, 0, 0.58, 0.24, 0.58, Math.PI)
      rod(silver, [0, -0.37, 0], [0, 0.044, 0], 0.048)
      glow(red, 0, 0.05, 0, 0.062)
      break
    }
    case '6416': {
      for (const x of [-1, 0, 1])
        for (const y of [-1, 0, 1])
          for (const z of [-1, 0, 1]) {
            const a = y * 0.37
            box(
              [ice, gold, red, 0x67b789, 0xb771ed][(x + 3 * y + z * 2 + 10) % 5],
              0.18 * (x * Math.cos(a) + z * Math.sin(a)),
              0.18 * y,
              0.18 * (z * Math.cos(a) - x * Math.sin(a)),
              0.16,
              0.16,
              0.16,
              0,
              a,
            )
          }
      break
    }
    case '2000':
    case '554': {
      for (let i = 0; i < 4; i++) {
        p(
          'tube',
          i % 2 ? ink : 0x61718a,
          0,
          -0.31 + i * 0.18,
          0,
          0.71 - i * 0.066,
          0.131,
          0.71 - i * 0.066,
        )
        p(
          '+tube',
          id === '554' ? red : ice,
          0,
          -0.238 + i * 0.18,
          0,
          0.62 - i * 0.066,
          0.017,
          0.62 - i * 0.066,
        )
      }
      radial(6, 0.232, (x, z) => p('tube', silver, x, -0.004, z, 0.041, 0.61, 0.041))
      if (id === '2000') orb(0x53a2ca, 0, 0.289, 0, 0.36, 0.202, 0.36)
      else box(ink, 0, 0.315, 0, 0.35, 0.116, 0.35)
      break
    }
    case '1122-1433':
    case '6820':
    case '6747':
    case '4974-1': {
      // Containment machinery around a suspended core.
      const f = id === '4974-1' ? gold : id === '6820' ? red : id === '6747' ? 0xce76ff : ice
      p('gem', f, 0, 0, 0, 0.35, 0.49, 0.35)
      radial(id === '1122-1433' ? 4 : 8, 0.315, (x, y, a, i) => {
        box(0x48668a, x, y, 0, 0.104, 0.209, 0.22, 0, 0, -a)
        p('+box', i % 2 ? f : gold, x, y, 0.117, 0.069, 0.026, 0.014, 0, 0, -a)
        rod(silver, [x, y, 0], [x * 1.48, y * 1.48, 0], 0.019)
      })
      ring(f, 0, 0, 0, 0.61)
      ring(f, 0, 0, 0, 0.69, 0.69, 0.69, 1.32)
      break
    }
    case '5000':
    case '1445-656': {
      orb(ink, 0, 0.247, 0, 0.23, 0.258, 0.24)
      box(ice, 0, 0.26, 0.11, 0.179, 0.059, 0.029)
      box(0x384758, 0, 0.027, 0, 0.27, 0.251, 0.192)
      for (const k of [-1, 1]) {
        box(0x637993, 0.185 * k, 0.004, 0, 0.085, 0.31, 0.124, 0, 0, k * 0.14)
        box(ink, 0.078 * k, -0.238, 0, 0.109, 0.31, 0.124)
        orb(silver, k * 0.166, 0.13, 0, 0.121)
      }
      p('+box', red, 0, 0.043, 0.1, 0.09, 0.017, 0.013)
      break
    }
    case '460-2490': {
      for (let j = 0; j < 9; j++) {
        const a = (j * tau) / 9
        orb(j % 2 ? 0x47f07d : 0x4dc9ac, 0.25 * Math.sin(a), 0.25 * Math.cos(a), -0.04, 0.21)
      }
      orb(0xffcb9d, 0, 0, 0, 0.5)
      orb(red, 0, -0.027, 0.252, 0.123)
      for (let k of [-1, 1]) orb(ink, k * 0.095, 0.073, 0.221, 0.05, 0.11, 0.055)
      break
    }
    case '1112-1536':
    case '286-2675': {
      glow(id === '1112-1536' ? 0xfffff4 : 0x050408, 0, 0, 0, 0.45)
      for (let j = 0; j < 3; j++) p('ring', 0x292659, 0, 0, 0, 0.57, 0.57, 0.57, 0, j * 0.32)
      break
    }
    case '1556-2678': {
      // Broken basalt plain with narrow silhouettes along the horizon.
      for (let j = -5; j <= 5; j++) {
        const x = j * 0.088,
          z = 0.06 * Math.cos(j * 2)
        p('rock', 0x27283c, x, -0.125, z, 0.29, 0.18 + 0.062 * Math.cos(j), 0.36)
        const h = 0.12 + 0.29 * Math.pow(Math.cos(j * 1.74), 6)
        box(0x181828, x, h / 2 - 0.08, z - 0.05, 0.046, h, 0.06, 0, 0, 0.11 * Math.sin(j))
        p('cone', 0x615672, x, h - 0.05, z - 0.05, 0.063, 0.085, 0.071)
        p('+box', 0xe8ab7a, x, h * 0.57 - 0.074, z - 0.015, 0.009, 0.03, 0.01, 0, 0, 0, 2)
      }
      break
    }
    case '389-365':
    case '317-2642': {
      p('rock', 0x6c6155, 0, -0.21, 0, 0.94, 0.32, 0.74)
      if (id === '389-365')
        for (let j = -1; j <= 1; j++) pine(j * 0.172, -0.12, 0, 0.32 + 0.12 * Math.cos(2 * j), 0x328271)
      else
        for (const k of [-1, 1]) {
          const col = k === 1 ? 0xf492bb : silver
          const x = k * 0.109,
            y = k === 1 ? 0.139 : 0.205
          orb(col, x, y, 0, 0.097, 0.109, 0.097)
          if (k === 1) orb(0x9b4174, x, y + 0.024, -0.02, 0.122, 0.103, 0.097)
          orb(col, x, y - 0.126, 0, 0.093, 0.16, 0.066)
          rod(col, [x, y - 0.083, 0], [0, 0.039, 0.036], 0.024)
          rod(col, [x, y - 0.083, 0], [x + k * 0.074, y - 0.213, 0.018], 0.024)
          for (const leg of [-1, 1])
            rod(col, [x + leg * 0.018, y - 0.18, 0], [x + leg * 0.046, -0.103, 0], 0.033)
        }
      break
    }
    case '423-2931': {
      // Seven amber silhouettes about a common shaft of light.
      glow(0xff8222, 0, 0, 0, 0.16, 0.78, 0.16)
      p('+gem', 0xffefad, 0, 0, 0, 0.19, 0.74, 0.19)
      radial(7, 0.235, (x, z, a, i) => {
        const y = 0.14 * Math.cos(a * 2)
        const hue = i === 3 ? 0xffef99 : 0xff7118
        glow(hue, x, y + 0.127, z, 0.068)
        p('+gem', hue, x, y - 0.052, z, 0.078, 0.31, 0.078)
        p('+gem', 0xff4924, x, y - 0.224, z, 0.023, 0.067, 0.023, 0, 0, 0, 2)
        for (const k of [-1, 1]) {
          rod(
            gold,
            [x, y + 0.03, z],
            [x + k * 0.07 * Math.cos(a), y + 0.118, z - k * 0.07 * Math.sin(a)],
            0.013,
            true,
            2,
          )
        }
      })
      for (const k of [-1, 1])
        ring(0xff9b40, 0, k * 0.19, 0, 0.54, 0.54, 0.54, Math.PI / 2 + k * 0.33, 0, 0, 2)
      break
    }
    case '1730':
    case '2480':
    case '2853':
    case '1461':
    case '6001':
    case '414-2455':
    case '1393-272':
    case '1405-311':
    case '1234-535':
    case '4661':
    case '1483':
    case '1041-618':
    case '1376-637': {
      const hell = id === '4661'
      p('rock', hell ? 0x93112d : 0x304163, 0, -0.22, 0, 0.97, 0.32, 0.74)
      for (let i = -2; i <= 2; i++) {
        const h = 0.15 + 0.32 * Math.cos((i + (parseInt(id, 10) % 17) * 0.41) * 1.11) ** 2
        tower(i * 0.136, -0.138, Math.abs(i) * 0.043, 0.13, h, hell ? 0xc83532 : c)
        if (hell || id === '1461' || id === '2853')
          p('cone', hell ? red : 0x87253c, i * 0.136, h - 0.066, Math.abs(i) * 0.043, 0.21, 0.17, 0.209)
      }
      if (id === '414-2455')
        for (let j = 0; j < 4; j++) p('tube', gold, 0.18, j * 0.038 - 0.069, 0.218, 0.176, 0.033, 0.176)
      if (id === '6001') ring(ice, 0, 0.11, -0.13, 0.71)
      if (id === '2480') ring(red, 0, 0.14, 0.239, 0.393)
      break
    }
    default:
      return false
  }
  return true
}
