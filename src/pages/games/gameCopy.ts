import type { Lang } from "@/data/types";
import { getGameLang } from "./_shared";

export interface GameCopy {
  title: string;
  desc: string;
}

const EN: Record<string, GameCopy> = {
  memory: { title: "Memory Cards", desc: "Find the matching pairs" },
  balloon: { title: "Balloon Pop", desc: "Pop the correct balloon" },
  sorter: { title: "Empty the Box", desc: "Pick the asked card and empty the box" },
  puzzle: { title: "Puzzle", desc: "Put the pieces together and hear the word" },
  triple: { title: "Triple Match", desc: "Match three and hear the word" },
  quiz: { title: "Quick Quiz", desc: "Score as much as you can in 60 seconds" },
  subway: { title: "Word Run", desc: "3D run! Move onto the lane with the correct card" },
  platform: { title: "Word Adventure", desc: "10 stages! Jump, run and collect the right cards" },
  party: { title: "Word Party", desc: "3D obstacle course: dodge hazards and choose the right gate" },
  kart: { title: "Word Race", desc: "3D kart race: take the turns and choose the right gate" },
  ciftlik: { title: "Word Farm", desc: "Block-world farm: plant, water, harvest and make creature friends" },
  flappy: { title: "Flying Bird", desc: "Grab the correct card and answer the questions" },
  snake: { title: "Snake Game", desc: "Eat the cards and pass the quiz" },
  runner: { title: "Space Battle", desc: "Hit the correct target and avoid the wrong one" },
  match3: { title: "Match 3", desc: "Line up three and collect them" },

  dev: { title: "Big & Small", desc: "Become big to crush, become small to pass underneath" },
  kopru: { title: "Long & Short", desc: "Extend the bridge to the right length" },
  firlat: { title: "Far & Near", desc: "Control the power and throw into the correct basket" },
  bardak: { title: "Full & Empty", desc: "Fill the glass and stop at the right moment" },
  terazi: { title: "Heavy & Light", desc: "Tip the seesaw to the correct side" },
  sikis: { title: "Thick & Thin", desc: "Move your legs to fit through the gaps" },
  semsiye: { title: "Open & Closed", desc: "Open to glide, close to dive" },
  gaz: { title: "Fast & Slow", desc: "Speed up for ramps and slow down at crossings" },
  kalabalik: { title: "Few & Many", desc: "Use fewer or more people for each obstacle" },
  atesbuz: { title: "Hot & Cold", desc: "Use heat to melt and cold to freeze" },
  inis: { title: "Hard & Soft", desc: "Land on soft surfaces and avoid hard ones" },
  eslesme: { title: "Same & Different", desc: "Control the twins and choose the right path" },
  saklan: { title: "Where?", desc: "Hide in the correct position" },
};

export function gameCopy(
  id: string,
  lang: Lang,
  fallback: GameCopy,
): GameCopy {
  return lang === "en" ? (EN[id] ?? fallback) : fallback;
}

export function gameTitle(id: string, lang: Lang, fallback: string): string {
  return lang === "en" ? (EN[id]?.title ?? fallback) : fallback;
}

/** Oyun ekranlarının kendi başlığı için seçili dili doğrudan okur. */
export function currentGameTitle(id: string, fallback: string): string {
  return gameTitle(id, getGameLang(), fallback);
}
