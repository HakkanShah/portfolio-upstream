/** A line under the 3D: what was just tapped, or what to try. Scenes never
 *  draw labels over themselves; they hand them to the caption instead. */
export type Caption = { title?: string; text: string; link?: { label: string; run: () => void } };
export type Control = { label: string; run: () => void };
/** Scenes call this with a caption, or null to go back to their default hint. */
export type Say = (caption: Caption | null) => void;

/** What every hero scene hands back to the director. */
export type Scene = {
  /** True while the visitor is mid-interaction (typing at the desk): the show waits. */
  readonly busy: boolean;
  /** Small actions shown in the caption line, like the cube's Scramble and Solve. */
  controls?: Control[];
  /** Put keyboard focus where the scene's main interaction is, if it has one. */
  focus?(): void;
  dispose(): void;
};

export type SceneKey = 'core' | 'galaxy' | 'cube' | 'desk';

export type SkillFace = { label: string; title: string; items: string[] };

export type DeskActions = {
  /** Scroll to a section of the page; false if there is no such section. */
  goTo(section: string): boolean;
  openResume(): void;
  openUrl(url: string): void;
  onCommand?(command: string): void;
};
