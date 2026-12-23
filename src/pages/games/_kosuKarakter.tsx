// ELİFBA KOŞUSU — OYUNCUNUN GÖVDESİ (Mim ya da dolaptaki kıyafetiyle başörtülü Elif).
//
// `SubwayGame.tsx`ten ayrıldı (23 Aralık 2026): düz işlev, kanca yok. Oyun ve örtünme bekçisi (`ortunme.test.ts`) aynı parçaları
// kullanır; bekçi kaynağı değil çizilen geometriyi ölçer. Ön = −Z (kamera arkadan bakar).
import type { Ref } from "react";
import * as THREE from "three";
import { MIM_RENK } from "@/lib/karakter";
import type { PartiKarakterTanim } from "./_partiKarakter";

/** Elif'in bacak salınımı (eteğin içinde kalsın diye). */
export const ETEK_SALINIM = 0.45;

/**
 * @param t Elif'in dolaptaki görünüşü (`oyuncuGorunusu`): etekli elbise, uzun tunik (bileğe iner) ya da şalvarlı tunik; `null` = Mim.
 */
export function kosuGovdesi(t: PartiKarakterTanim | null, refs?: Record<"armL" | "armR" | "legL" | "legR", Ref<THREE.Group>>) {
  const css = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
  const g = t && { ust: css(t.ust), alt: css(t.alt), ortu: css(t.basortu!), tunik: !!t.tunik };
  const salvar = !!t?.tunik && !t.uzunTunik;
  return (
    <>
      {/* Gövde: Mim'de sırtı zümrüt yelek, Elif'te giysinin üstü (etek ve örtü aşağıda) */}
      <mesh position={[0, 1.0, 0]}>
        <capsuleGeometry args={[0.3, 0.5, 4, 12]} />
        <meshLambertMaterial color={g?.ust ?? MIM_RENK.yelek} />
      </mesh>
      <mesh position={[0, 1.72, 0]}>
        <sphereGeometry args={[0.26, 14, 12]} />
        <meshLambertMaterial color={MIM_RENK.ten} />
      </mesh>
      {g ? (
        <>
          {/* 🧕 Başörtüsü: başı saran küre, yalnız yüz açık (önde, −Z) + omuzlara inen örtü */}
          <mesh position={[0, 1.74, 0.01]}>
            <sphereGeometry args={[0.29, 16, 12, Math.PI * 1.5 + 0.8, Math.PI * 2 - 1.6]} />
            <meshLambertMaterial color={g.ortu} side={THREE.DoubleSide} />
          </mesh>
          {/* Alın ve tepe: kürenin yüz açıklığı tepeye kadar çıkıyordu, başın üstü ten görünüyordu */}
          <mesh position={[0, 1.74, 0.01]}>
            <sphereGeometry args={[0.293, 16, 6, 0, Math.PI * 2, 0, 0.95]} />
            <meshLambertMaterial color={g.ortu} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.42, 0]}>
            <cylinderGeometry args={[0.22, 0.43, 0.42, 16, 1, true]} />
            <meshLambertMaterial color={g.ortu} side={THREE.DoubleSide} />
          </mesh>
          {g.tunik && (
            /* Dolama örtünün öne düşen ucu */
            <mesh position={[-0.13, 1.15, -0.33]} rotation-x={-0.08}>
              <boxGeometry args={[0.18, 0.46, 0.1]} />
              <meshLambertMaterial color={g.ortu} />
            </mesh>
          )}
          {salvar ? (
            /* Dizin altına inen tunik (altından bol şalvar görünür) */
            <mesh position={[0, 0.62, 0]}>
              <cylinderGeometry args={[0.31, 0.46, 0.52, 18, 1, true]} />
              <meshLambertMaterial color={g.ust} side={THREE.DoubleSide} />
            </mesh>
          ) : (
            /* Bol, bileğe inen çan etek (uzun tunikte tuniğin renginde) — bacaklar içinde kalır */
            <mesh position={[0, 0.49, 0]}>
              <cylinderGeometry args={[0.31, 0.5, 0.74, 18, 1, true]} />
              <meshLambertMaterial color={g.tunik ? g.ust : g.alt} side={THREE.DoubleSide} />
            </mesh>
          )}
        </>
      ) : (
        <>
          {/* Mim: kahve saç (başın arka yarısı) + altın şeritli yeşil takke */}
          <mesh position={[0, 1.73, 0.01]}>
            <sphereGeometry args={[0.268, 14, 10, 0, Math.PI]} />
            <meshLambertMaterial color={MIM_RENK.sac} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 1.93, 0]}>
            <cylinderGeometry args={[0.235, 0.25, 0.16, 18]} />
            <meshLambertMaterial color={MIM_RENK.takke} />
          </mesh>
          <mesh position={[0, 1.86, 0]}>
            <cylinderGeometry args={[0.258, 0.258, 0.05, 18]} />
            <meshLambertMaterial color={MIM_RENK.serit} />
          </mesh>
        </>
      )}
      {/* Sırt çantası (kameraya dönük) */}
      <mesh position={[0, 1.15, 0.28]}>
        <boxGeometry args={[0.4, 0.5, 0.22]} />
        <meshLambertMaterial color={MIM_RENK.serit} />
      </mesh>
      <group ref={refs?.armL} name="kol0" position={[-0.42, 1.32, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[0.15, 0.44, 0.15]} />
          <meshLambertMaterial color={g?.ust ?? MIM_RENK.gomlek} />
        </mesh>
        <mesh position={[0, -0.48, 0]}>
          <boxGeometry args={[0.13, 0.09, 0.13]} />
          <meshLambertMaterial color={MIM_RENK.ten} />
        </mesh>
      </group>
      <group ref={refs?.armR} name="kol1" position={[0.42, 1.32, 0]}>
        <mesh position={[0, -0.22, 0]}>
          <boxGeometry args={[0.15, 0.44, 0.15]} />
          <meshLambertMaterial color={g?.ust ?? MIM_RENK.gomlek} />
        </mesh>
        <mesh position={[0, -0.48, 0]}>
          <boxGeometry args={[0.13, 0.09, 0.13]} />
          <meshLambertMaterial color={MIM_RENK.ten} />
        </mesh>
      </group>
      {[refs?.legL, refs?.legR].map((ref, i) => (
        <group key={i} ref={ref} name={`bacak${i}`} position={[i === 0 ? -0.15 : 0.15, 0.62, 0]}>
          <mesh position={[0, -0.26, 0]}>
            <boxGeometry args={salvar ? [0.27, 0.5, 0.28] : [g ? 0.14 : 0.17, 0.5, g ? 0.15 : 0.2]} />
            <meshLambertMaterial color={g?.alt ?? MIM_RENK.pantolon} />
          </mesh>
          <mesh position={[0, -0.54, -0.03]}>
            <boxGeometry args={[0.18, 0.08, 0.26]} />
            <meshLambertMaterial color="#5a3a24" />
          </mesh>
        </group>
      ))}
    </>
  );
}
