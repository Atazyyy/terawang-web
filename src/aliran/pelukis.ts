// Pelukis aliran: WebGL2 tanpa pustaka. Satu panggilan gambar untuk semua garis (instancing).
import type { Tata } from './tata.ts'

export interface Suasana {
  /** Warna tiap cabang, 0–1. */
  warna: [number, number, number][]
  /** 0 = tinta di kertas, 1 = menyala di bawah lampu UV. */
  uv: number
}

const RUAS = 220
const MAKS = 420
const PER_GARIS = 8

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 a0; // v, u, r, arah
layout(location=1) in vec4 a1; // cabang, q, nyala, seikat
uniform vec2 uUkuran;   // piksel CSS
uniform float uDpr, uWaktu, uJarak, uPanjang, uAkhir, uSimpul, uTegak, uUv, uSorot, uSorotKuat, uTebal, uMuncul, uPudar;
uniform vec3 uTitik; // letak kursor (u, v) dan kuatnya
uniform vec3 uWarna[14];
out float vJauh; out float vSetengah; out float vPijar; out vec4 vWarna;
const float PI = 3.14159265;
void main(){
  float v0=a0.x, uJ=a0.y, r=a0.z, arah=a0.w;
  int id=gl_VertexID; float ruas=float(id/2); float sisi=(id%2==0)?-1.0:1.0;
  float t=ruas/${RUAS}.0;
  // Panjang batang dari titik masuk sampai awal belokan (sumbu lokal; tambalan datang dari arah muara).
  float masuk = arah>0.0 ? -24.0 : uPanjang+24.0;
  float belok = uJ - arah*r;
  float L1 = max(1.0, (belok-masuk)*arah);
  vec2 p, tg; float jarakBelok; float d;
  // Simpul butuh ruas yang rapat supaya lengkungnya mulus; sisa batang cukup jarang.
  float Ls = min(L1, uSimpul+24.0);
  if(t<0.56){ d = t<0.3 ? t/0.3*Ls : Ls+(t-0.3)/0.26*(L1-Ls); p=vec2(masuk+arah*d, v0); tg=vec2(arah,0.0); jarakBelok=L1-d; }
  else if(t<0.84){ float th=(t-0.56)/0.28*PI*0.5; p=vec2(belok+arah*r*sin(th), v0+r-r*cos(th)); tg=vec2(arah*cos(th), sin(th)); jarakBelok=0.0; d=L1+r*th; }
  else { float s=(t-0.84)/0.16; float y0=v0+r; p=vec2(uJ, mix(y0,uAkhir,s)); tg=vec2(0.0,1.0); jarakBelok=0.0; d=L1+r*PI*0.5+(uAkhir-y0)*s; }

  float i = v0/uJarak;
  float x = p.x;
  // Simpul: di sumber, garis-garis masih kusut seperti pola pengaman uang kertas, lalu terurai.
  float dariTepi = arah>0.0 ? x : uPanjang-x;
  float simpul = 1.0-smoothstep(0.0, uSimpul, dariTepi);
  float redam = smoothstep(0.0, 150.0, jarakBelok);
  float fam = mod(floor(i+0.5), 3.0);
  float g = 0.0;
  g += simpul*simpul*uJarak*7.5*sin(x*0.034 + fam*2.0944 + i*0.045 - uWaktu*0.42);
  g += simpul*uJarak*3.2*sin(x*0.061 - fam*2.0944 + i*0.02 + uWaktu*0.3);
  // Napas: batang bergerak pelan, garisnya merapat dan merenggang.
  g += redam*(3.2*sin(x*0.0062 - uWaktu*0.5) + 2.1*sin(x*0.0125 + i*0.055 - uWaktu*0.72));
  p.y += (t<0.56) ? g : 0.0;

  // Diraba: garis di sekitar kursor menyibak, tegak lurus arah garisnya.
  vec2 jauh = p-uTitik.xy;
  vec2 tegakLurus = vec2(-tg.y,tg.x);
  float sisih = dot(jauh, tegakLurus);
  p += tegakLurus*sign(sisih)*uTitik.z*exp(-dot(jauh,jauh)/2600.0)*(1.0-exp(-abs(sisih)/5.0));

  // Tebal garis: bayangan tabung (tebal di tepi ikatan) + gelombang ukiran yang berjalan searah aliran.
  float q=a1.y, seikat=a1.w;
  float tabung = mix(1.0, 0.52+0.86*pow(abs(2.0*q-1.0),1.7), smoothstep(4.0,14.0,seikat));
  float ukir = 0.5+0.5*sin(d*0.021 - i*0.16 - uWaktu*1.5);
  float w = uTebal*tabung*(0.72+0.5*ukir);
  float nyala=a1.z;
  float sorot = abs(a1.x-uSorot)<0.5 ? 1.0 : 0.0;
  float redup = mix(1.0, mix(0.16,1.0,sorot), uSorotKuat);
  w *= mix(1.0, mix(0.9,1.22,sorot), uSorotKuat);

  float pijar = uUv*5.0;
  float setengah = max(w*0.5, 0.5/uDpr);
  float lebar = setengah + 1.0/uDpr + pijar;
  vec2 n=vec2(-tg.y,tg.x);
  p += n*sisi*lebar;
  vec2 layar = uTegak>0.5 ? p.yx : p;
  gl_Position = vec4(layar.x/uUkuran.x*2.0-1.0, 1.0-layar.y/uUkuran.y*2.0, 0.0, 1.0);
  vJauh = sisi*lebar; vSetengah = setengah; vPijar = pijar;
  float isi = min(1.0, w*uDpr);
  int c=int(a1.x+0.5);
  float ujung = arah>0.0 ? smoothstep(-24.0, uPudar, x) : smoothstep(uPanjang+24.0, uPanjang-uPudar, x);
  vWarna = vec4(uWarna[c], isi*nyala*redup*mix(0.85,1.0,ukir)*mix(ujung,1.0,step(0.56,t)));
  // Aliran masuk pertama kali: garis memanjang dari sumber ke tujuannya.
  // Garis yang keluar di ujung batang ikut memudar kalau ujungnya bukan tepi layar.
  if(uTegak>0.5 && t<0.56) vWarna.a *= smoothstep(uPanjang+2.0, uPanjang-46.0, arah>0.0 ? x : -1e4);
  float batas = uMuncul*(uPanjang*1.15+uAkhir) ;
  vWarna.a *= 1.0-smoothstep(batas-90.0, batas, d);
}`

const FRAG = `#version 300 es
precision highp float;
in float vJauh; in float vSetengah; in float vPijar; in vec4 vWarna;
uniform float uDpr, uUv;
out vec4 warna;
void main(){
  float d=abs(vJauh);
  float inti = clamp((vSetengah-d)*uDpr+0.5, 0.0, 1.0);
  if(uUv<0.01){ float a=inti*vWarna.a; warna=vec4(vWarna.rgb*a, a); return; }
  float cahaya = exp(-d*d/5.5)*0.16 + exp(-d*d/1.2)*0.12;
  float a=inti*vWarna.a;
  vec3 terang = mix(vWarna.rgb, vWarna.rgb*1.25+0.12, uUv);
  warna = vec4(terang*a + vWarna.rgb*cahaya*vWarna.a*uUv, a*(1.0-uUv*0.85));
}`

function rakit(gl: WebGL2RenderingContext, jenis: number, isi: string): WebGLShader {
  const s = gl.createShader(jenis)!
  gl.shaderSource(s, isi)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader gagal')
  return s
}

export class Pelukis {
  private gl: WebGL2RenderingContext
  private prog: WebGLProgram
  private penyangga: WebGLBuffer
  private kini = new Float32Array(MAKS * PER_GARIS)
  private tuju = new Float32Array(MAKS * PER_GARIS)
  private laju = new Float32Array(MAKS * PER_GARIS)
  private n = 0
  private tata: Tata | null = null
  private lok = new Map<string, WebGLUniformLocation | null>()
  private lebar = 0
  private tinggi = 0
  private dpr = 1
  private sorotTuju = -1
  private sorot = -1
  private sorotKuat = 0
  private uv = 0
  private uvTuju = 0
  private warna = new Float32Array(14 * 3)
  private warnaTuju = new Float32Array(14 * 3)
  private pertama = true
  private titik: [number, number] = [-999, -999]
  private titikKuat = 0
  private titikTuju = 0
  private kanvas: HTMLCanvasElement
  tenang = false
  /** 0 = belum ada garis, 1 = semua garis sampai tujuan. */
  muncul = 1

  constructor(kanvas: HTMLCanvasElement) {
    this.kanvas = kanvas
    const gl = kanvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' })
    if (!gl) throw new Error('WebGL2 tidak tersedia')
    this.gl = gl
    const prog = gl.createProgram()!
    gl.attachShader(prog, rakit(gl, gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, rakit(gl, gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'program gagal')
    this.prog = prog
    this.penyangga = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, this.penyangga)
    gl.bufferData(gl.ARRAY_BUFFER, this.kini.byteLength, gl.DYNAMIC_DRAW)
    for (const [l, geser] of [[0, 0], [1, 16]] as const) {
      gl.enableVertexAttribArray(l)
      gl.vertexAttribPointer(l, 4, gl.FLOAT, false, PER_GARIS * 4, geser)
      gl.vertexAttribDivisor(l, 1)
    }
    gl.useProgram(prog)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }

  private u(nama: string) {
    if (!this.lok.has(nama)) this.lok.set(nama, this.gl.getUniformLocation(this.prog, nama))
    return this.lok.get(nama)!
  }

  aturUkuran(lebar: number, tinggi: number, dpr: number) {
    // Batasi jumlah piksel supaya HP beresolusi tinggi tetap lancar.
    const batas = Math.sqrt(5_500_000 / Math.max(1, lebar * tinggi))
    this.dpr = Math.min(dpr, Math.max(1, batas))
    this.lebar = lebar
    this.tinggi = tinggi
    const w = Math.round(lebar * this.dpr)
    const h = Math.round(tinggi * this.dpr)
    if (this.kanvas.width !== w || this.kanvas.height !== h) {
      this.kanvas.width = w
      this.kanvas.height = h
    }
  }

  aturTata(t: Tata, langsung = false) {
    this.tata = t
    const n = Math.min(MAKS, t.garis.length)
    // Urutkan dari tepi luar batang supaya garis yang sama tetap menjadi garis yang sama saat angkanya berubah.
    const urut = [...t.garis].sort((a, z) => a.v - z.v).slice(0, n)
    for (let i = 0; i < Math.max(n, this.n); i++) {
      const o = i * PER_GARIS
      const g = urut[i]
      if (g) {
        this.tuju.set([g.v, g.u, g.r, g.arah, g.cabang, g.q, 1, g.seikat], o)
        if (i >= this.n || this.pertama || langsung) {
          this.kini.set(this.tuju.subarray(o, o + PER_GARIS), o)
          this.laju.fill(0, o, o + PER_GARIS)
          if (!this.pertama && !langsung) this.kini[o + 6] = 0
        }
      } else this.tuju[o + 6] = 0
    }
    this.n = Math.max(n, this.n)
    this.pertama = false
  }

  aturSuasana(s: Suasana, langsung = false) {
    s.warna.forEach((w, i) => this.warnaTuju.set(w, i * 3))
    this.uvTuju = s.uv
    if (langsung) {
      this.warna.set(this.warnaTuju)
      this.uv = s.uv
    }
  }

  aturSorot(cabang: number) {
    this.sorotTuju = cabang
    if (cabang >= 0) this.sorot = cabang
  }

  /** Letak kursor di sumbu gambar (piksel kanvas), atau null kalau tidak ada. */
  aturTitik(x: number, y: number, ada: boolean) {
    if (ada) this.titik = this.tata?.tegak ? [y, x] : [x, y]
    this.titikTuju = ada && !this.tenang ? 13 : 0
  }

  /** Gambar satu bingkai. `dt` detik sejak bingkai lalu. Mengembalikan true kalau masih ada yang bergerak menuju tujuannya. */
  lukis(waktu: number, dt: number): boolean {
    const gl = this.gl
    const t = this.tata
    if (!t || !this.lebar) return false
    let gerak = false
    const h = Math.min(dt, 1 / 30)
    for (let i = 0; i < this.n; i++) {
      // Garis luar menyusul sedikit lebih lambat: perubahan terlihat seperti gelombang, bukan lompatan.
      const kaku = this.tenang ? 1e4 : 150 - 70 * (i / Math.max(1, this.n))
      const redam = 2 * Math.sqrt(kaku) * 0.92
      const o = i * PER_GARIS
      for (const k of [0, 1, 2, 5, 6, 7]) {
        const j = o + k
        const beda = this.tuju[j] - this.kini[j]
        if (this.tenang) {
          this.kini[j] = this.tuju[j]
          continue
        }
        this.laju[j] += (beda * kaku - this.laju[j] * redam) * h
        this.kini[j] += this.laju[j] * h
        if (Math.abs(beda) > 0.01 || Math.abs(this.laju[j]) > 0.02) gerak = true
      }
      this.kini[o + 3] = this.tuju[o + 3]
      this.kini[o + 4] = this.tuju[o + 4]
    }
    const lembut = this.tenang ? 1 : 1 - Math.exp(-dt * 5)
    for (let i = 0; i < this.warna.length; i++) this.warna[i] += (this.warnaTuju[i] - this.warna[i]) * lembut
    this.uv += (this.uvTuju - this.uv) * lembut
    this.sorotKuat += ((this.sorotTuju >= 0 ? 1 : 0) - this.sorotKuat) * (this.tenang ? 1 : 1 - Math.exp(-dt * 11))
    this.titikKuat += (this.titikTuju - this.titikKuat) * (1 - Math.exp(-dt * 7))
    if (Math.abs(this.uvTuju - this.uv) > 0.004) gerak = true

    gl.viewport(0, 0, this.kanvas.width, this.kanvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(this.prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.penyangga)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.kini.subarray(0, this.n * PER_GARIS))
    gl.uniform2f(this.u('uUkuran'), this.lebar, this.tinggi)
    gl.uniform1f(this.u('uDpr'), this.dpr)
    gl.uniform1f(this.u('uWaktu'), waktu)
    gl.uniform1f(this.u('uJarak'), t.jarak)
    gl.uniform1f(this.u('uPanjang'), t.panjang)
    gl.uniform1f(this.u('uAkhir'), t.vAkhir)
    gl.uniform1f(this.u('uSimpul'), Math.max(60, t.padAwal - t.rMin))
    gl.uniform1f(this.u('uMuncul'), this.muncul >= 1 ? 9 : this.muncul)
    gl.uniform3f(this.u('uTitik'), this.titik[0], this.titik[1], this.titikKuat)
    gl.uniform1f(this.u('uTegak'), t.tegak ? 1 : 0)
    gl.uniform1f(this.u('uPudar'), t.tegak ? 84 : 30)
    gl.uniform1f(this.u('uUv'), this.uv)
    gl.uniform1f(this.u('uSorot'), this.sorot)
    gl.uniform1f(this.u('uSorotKuat'), this.sorotKuat)
    gl.uniform1f(this.u('uTebal'), Math.max(0.62, t.jarak * 0.56))
    gl.uniform3fv(this.u('uWarna'), this.warna)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (RUAS + 1) * 2, this.n)
    return gerak
  }
}
