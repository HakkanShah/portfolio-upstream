/** What every hero scene hands back to the director. */
export type Scene = {
  /** True while the visitor is mid-interaction (typing, a card open): the show waits. */
  readonly busy: boolean;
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
