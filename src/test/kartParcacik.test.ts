// 🔥 Kelime Yarışı: iki egzoz borusu da alev, iki arka teker de duman ve kıvılcım çıkarır. Kullanıcı, 20 Aralık 2026:
// *"O sadece bir tane egzozdan çıkıyor, diğer egzozdan çıkmıyor."* Kare başına çoğu zaman TEK tane yayılıyor ve sıra
// her çağrıda sıfırdan başlıyordu; oyunun kullandığı yayıcı (`surusParcaciklari`) burada aynen çağrılır.
import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { surusParcaciklari, EGZOZ, ARKA_TEKER, type ParcacikYay } from "@/pages/games/_kartEfekt";

function kur() {
  const parlak: ParcacikYay[] = [], duman: ParcacikYay[] = [];
  const yay = surusParcaciklari({ parlak: { yay: (p) => parlak.push(p) }, duman: { yay: (p) => duman.push(p) } });
  const yarisci = (id: number, x: number) => {
    const group = new THREE.Group();
    group.position.set(x, 0, 0);
    group.updateMatrixWorld(true);
    return { id, group };
  };
  return { parlak, duman, yay, yarisci };
}

/** Yayılan tanelerin yarışçının yerelinde hangi kaynaktan çıktığı (sol/sağ = yerel x'in işareti). */
const taraflar = (l: ParcacikYay[], x0: number) => {
  const sol = l.filter((p) => p.x - x0 > 0).length, sag = l.filter((p) => p.x - x0 < 0).length;
  return { sol, sag };
};

describe("🔥 yarış parçacıkları iki kaynaktan da çıkar", () => {
  it("kare başına tek alev tanesi: iki boru sırayla yanar", () => {
    const { parlak, yay, yarisci } = kur();
    const a = yarisci(0, 0);
    for (let kare = 0; kare < 20; kare++) yay.alev(a, [0xff7a18], 1);
    expect(taraflar(parlak, 0)).toEqual({ sol: 10, sag: 10 });
    expect(Math.abs(parlak[0].x)).toBeCloseTo(Math.abs(EGZOZ[0][0]), 5);
  });

  it("iki yarışçı aynı karede sırayla yaysa da her birinin iki borusu yanar", () => {
    const { parlak, yay, yarisci } = kur();
    const a = yarisci(0, 0), b = yarisci(5, 100);
    for (let kare = 0; kare < 20; kare++) { yay.alev(a, [1], 1); yay.alev(b, [1], 1); }
    expect(taraflar(parlak.filter((p) => p.x < 50), 0)).toEqual({ sol: 10, sag: 10 });
    expect(taraflar(parlak.filter((p) => p.x > 50), 100)).toEqual({ sol: 10, sag: 10 });
  });

  it("kare başına tek duman ve kıvılcım tanesi: iki arka teker sırayla", () => {
    const { parlak, duman, yay, yarisci } = kur();
    const a = yarisci(0, 0);
    for (let kare = 0; kare < 20; kare++) { yay.duman(a, 1); yay.kivilcim(a, 2, 1); }
    expect(taraflar(duman, 0)).toEqual({ sol: 10, sag: 10 });
    expect(taraflar(parlak, 0)).toEqual({ sol: 10, sag: 10 });
    expect(Math.abs(duman[0].x)).toBeCloseTo(Math.abs(ARKA_TEKER[0][0]), 5);
  });
});
