// Dedicated miniatures. Measurements are relative to the common display stand.
// Curved outlines use only the primitives already batched by atelier.
const tau = 2 * Math.PI
const ink = 0x101626,
  pearl = 0xf3e9ca,
  gold = 0xe3a444,
  blue = 0x81eeff
const signs = [-1, 1]

export function icons(id, p, rod) {
  const box = (...a) => p('box', ...a)
  const sphere = (...a) => p('sphere', ...a)
  const glow = (...a) => p('+sphere', ...a)
  const loop = (...a) => p('+ring', ...a)
  function link(color, points, w, lit = false, tier = 1) {
    for (let i = 1; i < points.length; i++) rod(color, points[i - 1], points[i], w, lit, tier)
  }
  function radial(count, draw) {
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count
      draw(Math.cos(a), Math.sin(a), a, i)
    }
  }

  switch (id) {
    case '1363-688': {
      // Malidramagiuan. The diagram shows a dark angular silhouette, with
      // upper pairs of sharply bent arms reaching into S17 Deep Well.
      const black = 0x504462
      sphere(black, 0, 0.157, 0.04, 0.18, 0.16, 0.16)
      loop(0xcbb9a4, 0, 0.157, 0.116, 0.105)
      p('rock', black, -0.02, -0.022, 0, 0.11, 0.262, 0.107, 0, 0, -0.19)
      for (const s of signs) {
        for (let i = 0; i < 2; i++) {
          const x = s * (0.218 + i * 0.057),
            y = 0.06 - i * 0.061,
            z = 0.03 - i * 0.1
          link(
            black,
            [
              [0, 0.074, 0],
              [x, y, z],
              [x + s * 0.087, y + 0.188, z - 0.018],
              [x + s * 0.15, y + 0.251, z + 0.034],
            ],
            0.028,
          )
          rod(
            pearl,
            [x + s * 0.15, y + 0.251, z + 0.034],
            [x + s * 0.162, y + 0.29, z + 0.05],
            0.012,
            true,
            2,
          )
        }
        link(
          black,
          [
            [-0.044, -0.11, 0],
            [s * 0.148, -0.21, 0.057],
            [s * 0.106, -0.32, -0.033],
            [s * 0.18, -0.356, 0.015],
          ],
          0.034,
        )
      }
      break
    }
    case '537-2948': {
      // Pendulum Station, a suspended square with bevelled illuminated faces.
      rod(0x849bec, [0, 0.215, 0], [0, 0.633, 0], 0.023)
      box(ink, 0, 0.61, 0, 0.323, 0.064, 0.14)
      loop(blue, 0, 0.247, 0, 0.083)
      for (const k of signs) {
        box(0x697ce7, 0, 0, k * 0.055, 0.339, 0.339, 0.114, 0, 0, Math.PI / 4)
        box(0x1f306e, 0, 0, k * 0.118, 0.28, 0.28, 0.016, 0, 0, Math.PI / 4)
        p('+box', blue, 0, 0, k * 0.131, 0.095, 0.095, 0.012, 0, 0, Math.PI / 4)
        for (let i = -1; i <= 1; i++)
          p('+box', 0x87acff, i * 0.029, 0.098, k * 0.129, 0.015, 0.026, 0.015, 0, 0, 0, 2)
      }
      break
    }
    case '1217-1407': {
      // A black crescent against a pale eclipsed sun, matching the drawing.
      glow(0xf2ebd7, 0, 0, -0.051, 0.55, 0.55, 0.059)
      glow(0x04050c, -0.032, 0, 0.007, 0.436, 0.458, 0.119)
      glow(0xf2ebd7, 0.057, 0, 0.043, 0.341, 0.332, 0.101)
      radial(35, (x, y, a, i) =>
        p(
          '+box',
          0xeceff9,
          x * 0.336,
          y * 0.336,
          -0.051,
          0.006,
          i % 2 ? 0.112 : 0.061,
          0.006,
          0,
          0,
          a - Math.PI / 2,
        ),
      )
      loop(0xbdb4a1, 0, 0, -0.056, 0.58)
      break
    }
    case '201': {
      // A brass and steel medical stand with glass reservoirs and tubing.
      rod(0xa3adbe, [0, -0.313, 0], [0, 0.366, 0], 0.033)
      box(gold, 0, 0.308, 0, 0.47, 0.027, 0.046)
      radial(4, (x, z) => {
        rod(ink, [0, -0.22, 0], [x * 0.212, -0.304, z * 0.212], 0.029)
        sphere(0x493a32, x * 0.212, -0.325, z * 0.212, 0.069)
      })
      for (const s of signs) {
        const x = 0.163 * s
        rod(gold, [x, 0.235, 0], [x, 0.311, 0], 0.021)
        p('tube', 0x9bccc4, x, 0.145, 0, 0.104, 0.151, 0.104)
        sphere(0x77b4bd, x, 0.079, 0, 0.103, 0.076, 0.102)
        p('tube', gold, x, 0.217, 0, 0.111, 0.025, 0.111)
        link(
          0x46251d,
          [
            [x, 0.059, 0],
            [x, -0.066, 0.031],
            [x * 0.56, -0.133, 0.05],
            [0, -0.06, 0.06],
          ],
          0.017,
        )
        for (let i = 0; i < 4; i++)
          box(ink, x, 0.107 + 0.025 * i, 0.052, 0.032, 0.005, 0.004, 0, 0, 0, 2)
      }
      loop(gold, 0, 0.014, 0.047, 0.102)
      break
    }
    case '1689-a': {
      // Slumped burlap and an open cuff, visibly distinct from SCP-2545.
      sphere(0xb38354, 0, -0.117, 0, 0.555, 0.555, 0.461)
      p('tube', 0x93623c, 0, 0.111, 0, 0.466, 0.235, 0.402, 0, 0, -0.061)
      p('ring', 0xe1b575, -0.009, 0.215, 0, 0.503, 0.432, 0.92, Math.PI / 2, 0, 0.049)
      radial(12, (x, z, a, i) => {
        const r = i % 3 ? 0.15 : 0.065
        sphere(
          i % 2 ? 0xb68143 : 0xeab266,
          x * r,
          0.224 + (i % 3 === 0 ? 0.072 : 0),
          z * r,
          0.137,
          0.136,
          0.161,
          0.27,
          a,
        )
        rod(0x63432e, [0.213 * x, 0.023, 0.19 * z], [0.228 * x, 0.203, 0.195 * z], 0.013, false, 2)
      })
      for (const s of signs)
        rod(0xe8b675, [s * 0.053, -0.075, 0.23], [s * 0.045, 0.014, 0.215], 0.011, false, 2)
      break
    }
    case '3535-2': {
      p('tube', 0x72452c, 0, -0.134, 0, 0.099, 0.454, 0.099)
      for (let i = 0; i < 3; i++)
        p(
          'cone',
          [0x15464a, 0x186554, 0x39a583][i],
          0,
          -0.054 + 0.152 * i,
          0,
          0.674 - i * 0.142,
          0.411,
          0.674 - i * 0.142,
        )
      for (let i = 0; i < 18; i++) {
        const a = i * 1.77,
          r = 0.26 - 0.0088 * i
        glow(
          [0xf9d860, 0xf23042, 0x81cfff][i % 3],
          Math.sin(a) * r,
          -0.194 + 0.027 * i,
          Math.cos(a) * r,
          0.048,
        )
      }
      p('+gem', gold, 0, 0.421, 0, 0.096, 0.129, 0.096)
      break
    }
    case '2456': {
      // Broken dream world, reflected in an eye.
      for (const s of signs) {
        const arc = []
        for (let i = -5; i <= 5; i++) arc.push([i * 0.087, s * (1 - (i * i) / 25) * 0.254, -0.068])
        link(0xf2b251, arc, 0.019, true)
      }
      radial(9, (x, y, a, i) => {
        const r = i % 3 ? 0.126 : 0.162
        p('rock', i % 2 ? 0x247f77 : 0x185d84, r * x, r * y, 0.015, 0.13, 0.122, 0.181, 0.13, 0, a)
      })
      glow(0xffd572, 0, 0, 0.086, 0.119)
      loop(blue, 0, 0, 0.008, 0.468)
      break
    }
    case '5500': {
      // A listening helmet under a vacuum bell. The waveform is schematic.
      p('tube', 0x364863, 0, -0.292, 0, 0.564, 0.105, 0.473)
      sphere(ink, 0, 0.053, 0, 0.396, 0.444, 0.354)
      loop(pearl, 0, 0.069, 0.115, 0.376)
      for (const s of signs) {
        box(gold, s * 0.21, 0.067, 0, 0.081, 0.159, 0.163)
        rod(0x859ab7, [s * 0.21, 0.048, 0], [s * 0.21, -0.267, 0], 0.023)
      }
      for (let i = -5; i <= 5; i++) {
        const h = i === 0 ? 0.17 : 0.016 + 0.104 * Math.cos(i * 2.5) ** 2
        p('+box', blue, 0.026 * i, 0.064, 0.186, 0.014, h, 0.012)
      }
      break
    }
    case '3799': {
      p('rock', 0x36647c, 0, -0.235, 0, 0.876, 0.281, 0.658)
      p('rock', 0xdbfbff, 0, -0.181, 0, 0.739, 0.212, 0.527)
      glow(0xefedff, 0, 0.193, 0, 0.307)
      box(0x902c29, 0.141, -0.058, 0.1, 0.111, 0.108, 0.115)
      p('cone', ink, 0.141, 0.019, 0.1, 0.17, 0.079, 0.17)
      radial(15, (x, z, a, i) =>
        p(
          '+gem',
          blue,
          0.272 * x,
          0.08 + 0.171 * Math.sin(i * 2.2),
          0.259 * z,
          0.018,
          0.031,
          0.018,
          0,
          0,
          a,
          2,
        ),
      )
      break
    }
    case '7005': {
      // Cross-world transportation. The mark on the map resembles a plane.
      loop(0xf04bff, 0, 0.035, -0.174, 0.672)
      for (const k of signs) {
        rod(blue, [k * 0.142, -0.081, -0.331], [k * 0.212, -0.289, 0.357], 0.022, true)
        box(pearl, k * 0.186, 0.063, 0.018, 0.45, 0.031, 0.139, 0, k * 0.32, 0)
        p('tube', 0x2f8dad, k * 0.126, 0.006, 0.048, 0.068, 0.177, 0.068, 1.571)
      }
      sphere(0xd0dcef, 0, 0.074, 0, 0.142, 0.145, 0.727)
      sphere(ink, 0, 0.121, 0.209, 0.118, 0.072, 0.122)
      box(0x844cad, 0, 0.176, -0.239, 0.04, 0.166, 0.136, -0.34)
      break
    }
    case '4800': {
      for (const s of signs) {
        const f = s === 1 ? blue : 0xdf8cff
        loop(f, s * 0.121, 0.027, 0, 0.436, 0.436, 0.436, 0, -s * 0.44)
        link(
          f,
          [
            [s * 0.245, 0.17, 0],
            [s * 0.148, 0.126, 0.076],
            [0, 0.019, 0.149],
          ],
          0.019,
          true,
        )
      }
      glow(0xffedd3, 0, 0.019, 0.149, 0.141)
      rod(0xfcecd5, [0, 0.019, 0.149], [0, -0.281, 0.168], 0.024, true)
      break
    }
    case '5618': {
      // Fractured disk, with daylight through the radial fissures.
      radial(8, (x, y, a, i) => {
        const r = i === 1 ? 0.269 : 0.212
        box(i % 2 ? 0x686370 : 0x434357, r * x, r * y, 0.011 * i, 0.259, 0.127, 0.109, 0, 0, a)
        p(
          '+box',
          pearl,
          0.23 * Math.cos(a + 0.3927),
          0.23 * Math.sin(a + 0.3927),
          0.127,
          0.008,
          0.204,
          0.007,
          0,
          0,
          a - 1.178,
          2,
        )
      })
      p('rock', 0x64576f, 0, 0, 0, 0.176, 0.161, 0.154)
      break
    }
    case '6200': {
      const lilac = 0xc999ff
      sphere(0x353452, 0, -0.02, 0, 0.405, 0.51, 0.41)
      sphere(0x322334, 0, -0.184, 0.033, 0.328, 0.325, 0.352)
      loop(lilac, 0, 0.161, 0, 0.58, 0.58, 0.58, 1.25)
      for (const k of signs) {
        rod(pearl, [k * 0.042, -0.037, 0.211], [k * 0.123, -0.05, 0.177], 0.017)
        p('+gem', lilac, k * 0.255, 0.18, 0.11, 0.06, 0.101, 0.06)
      }
      const trace = [-0.006, 0.026, -0.015, 0.101, -0.053, 0.164, -0.089, 0.037, 0.011, 0.006]
      link(
        lilac,
        trace.map((y, i) => [(i - 4.5) * 0.041, y + 0.214, 0.205]),
        0.013,
        true,
      )
      break
    }
    case '750-2525': {
      // A bat-wielding D-Class figure in the black opening of 2Q2-W1E-R18.
      glow(0x050510, 0, 0, -0.05, 0.79, 0.99, 0.22)
      loop(0x6188ad, 0, 0, -0.04, 0.8, 1, 0.25)
      const suit = 0xf67221
      sphere(suit, 0, -0.056, 0.105, 0.205, 0.321, 0.144)
      sphere(pearl, 0, 0.151, 0.118, 0.224, 0.2, 0.19)
      for (const k of signs) {
        p('cone', 0xb47c48, k * 0.076, 0.245, 0.113, 0.084, 0.107, 0.084, 0, 0, -k * 0.27)
        sphere(ink, k * 0.048, 0.17, 0.202, 0.029, 0.043, 0.021)
        rod(suit, [k * 0.053, -0.145, 0.11], [k * 0.094, -0.373, 0.136], 0.077)
        rod(suit, [k * 0.087, 0.032, 0.108], [k * 0.17, -0.114, 0.153], 0.06)
        box(ink, k * 0.095, -0.376, 0.151, 0.087, 0.046, 0.139)
      }
      sphere(0x692713, 0, 0.131, 0.215, 0.036)
      rod(0xc69c72, [-0.13, -0.08, 0.16], [-0.341, -0.251, 0.18], 0.034)
      rod(pearl, [-0.23, -0.166, 0.17], [-0.36, -0.269, 0.19], 0.055)
      break
    }
    case '1145-2690': {
      // Interlocking corridors with rooms opening onto an interior courtyard.
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2
        const x = 0.217 * Math.cos(a),
          z = 0.217 * Math.sin(a)
        box(0xdbdfcb, x, -0.103, z, 0.157, 0.47, 0.59, 0, -a)
        for (let j = -1; j <= 1; j++) {
          const dx = Math.cos(a) * 0.081 - Math.sin(a) * j * 0.165
          const dz = Math.sin(a) * 0.081 + Math.cos(a) * j * 0.165
          box(ink, x + dx, -0.094, z + dz, 0.019, 0.294, 0.128, 0, -a)
          p('+box', 0x8efa76, x + dx, 0.084, z + dz, 0.022, 0.024, 0.119, 0, -a)
          box(
            0x49994b,
            x - Math.sin(a) * j * 0.165,
            0.142,
            z + Math.cos(a) * j * 0.165,
            0.137,
            0.018,
            0.146,
            0,
            -a,
            0,
            2,
          )
        }
      }
      break
    }
    case '6747-a1': {
      glow(0x02010c, 0, 0, 0, 0.37)
      radial(7, (x, y, a) => {
        const points = []
        for (let i = 0; i <= 7; i++) {
          const r = 0.143 + i * 0.048
          points.push([r * Math.cos(a + i * 0.21), r * Math.sin(a + i * 0.21), -0.024 * i])
        }
        link(0xc1b0fa, points, 0.014, true)
      })
      break
    }
    case '3890': {
      // The windswept plain, colonnade and free-standing red lintel.
      sphere(0xe2ae72, 0, -0.3, 0, 0.97, 0.171, 0.77)
      for (let i = 0; i < 5; i++) {
        const x = -0.39 + i * 0.055
        p('tube', pearl, x, -0.141, -0.075, 0.037, 0.24, 0.037)
        box(pearl, x, -0.015, -0.075, 0.055, 0.027, 0.058)
      }
      box(pearl, -0.286, 0.009, -0.075, 0.29, 0.033, 0.072, 0, 0, 0.047)
      for (const k of signs)
        box(0x9b3720, 0.153 + k * 0.099, -0.056, 0, 0.057, 0.397, 0.098, 0, 0, 0.114)
      box(0xbe4620, 0.124, 0.133, 0, 0.344, 0.082, 0.137, 0, 0, -0.114)
      box(0x50434b, 0.357, -0.128, 0.034, 0.121, 0.225, 0.145, 0, 0, -0.48)
      sphere(ink, -0.066, -0.09, 0.146, 0.042)
      rod(ink, [-0.066, -0.118, 0.146], [-0.066, -0.234, 0.146], 0.028)
      for (let i = 0; i < 13; i++)
        p(
          'rock',
          0xbb804c,
          0.38 * Math.sin(3 * i),
          -0.226,
          0.24 * Math.cos(4 * i),
          0.05,
          0.035,
          0.06,
          0,
          i,
          0,
          2,
        )
      break
    }
    case '3004': {
      // Stained-glass cicada resting over ranks of narrow stone spires.
      // Step the foundations down the slope, with each pier set into the bark.
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.058
        const base = -0.48 - 0.55 * x
        const top = -0.22 - 0.2 * x + 0.055 * Math.cos(i * 0.82) ** 2
        box(0x777489, x, (top + base) / 2, -0.06, 0.048, top - base, 0.14)
        p('cone', gold, x, top + 0.042, -0.06, 0.066, 0.092, 0.078)
      }
      for (let i = 0; i < 8; i++) {
        const r = 0.146 + 0.086 * Math.sin((Math.PI * i) / 8)
        sphere(i % 2 ? ink : gold, 0.228 - i * 0.077, 0.021, 0, 0.119, r, r)
      }
      sphere(0x392332, 0.258, 0.04, 0, 0.23, 0.239, 0.237)
      for (const k of signs) {
        sphere(0xc02527, 0.306, 0.081, k * 0.09, 0.101)
        rod(ink, [0.322, 0.113, k * 0.04], [0.418, 0.211, k * 0.097], 0.012)
        for (let i = 0; i < 3; i++) {
          const x = 0.204 - 0.127 * i
          link(
            ink,
            [
              [x, 0.01, k * 0.057],
              [x + 0.06, -0.031, k * 0.114],
              [x - 0.03, -0.167, k * 0.139],
            ],
            0.019,
          )
        }
        sphere(0x56b8cb, -0.083, 0.193, k * 0.151, 0.704, 0.166, 0.047, k * 0.31, 0, -0.246)
        for (let j = 0; j <= 6; j++) {
          const x = 0.188 - j * 0.089,
            y = 0.134 + j * 0.022
          rod(gold, [x, y - 0.047, k * 0.178], [x - 0.1, y + 0.071, k * 0.17], 0.012, true, 2)
        }
        rod(gold, [0.23, 0.14, k * 0.19], [-0.37, 0.333, k * 0.19], 0.017, true)
      }
      break
    }
    case '1138-2579': {
      // The tree-side bear leans towards the right, including its feet.
      const fur = 0x955330
      sphere(fur, 0, -0.065, 0, 0.394, 0.479, 0.332, 0, 0, -0.39)
      sphere(fur, 0.109, 0.186, 0, 0.36, 0.312, 0.31, 0, 0, -0.39)
      sphere(0xcf8b51, 0.096, 0.147, 0.122, 0.179, 0.12, 0.115)
      sphere(ink, 0.095, 0.166, 0.179, 0.044)
      for (const k of signs) {
        sphere(fur, 0.147 + k * 0.132, 0.309 - k * 0.051, 0, 0.111)
        sphere(ink, 0.118 + k * 0.069, 0.206 - k * 0.028, 0.146, 0.032)
        sphere(fur, k * 0.223, -0.06 - k * 0.076, 0, 0.114, 0.279, 0.117, 0, 0, k * 0.655 - 0.39)
        sphere(fur, -0.084 + k * 0.117, -0.252 - k * 0.041, 0, 0.127, 0.205, 0.134, 0, 0, -0.38)
      }
      break
    }
    case '606-2354': {
      // Continuous-looking Command mark hanging below the small bough.
      rod(0x6c7e95, [0, 0.14, 0], [0, 0.52, 0], 0.017)
      for (const s of signs) {
        for (const t of signs) loop(0x85accc, s * 0.226, t * 0.226, 0, 0.187)
        rod(0x85accc, [s * 0.132, -0.226, 0], [s * 0.132, 0.226, 0], 0.022, true)
        rod(0x85accc, [-0.226, s * 0.132, 0], [0.226, s * 0.132, 0], 0.022, true)
      }
      break
    }
    default:
      return false
  }
  return true
}
