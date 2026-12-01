export interface MouseData {
  position: [number, number];
  buttons: [boolean, boolean, boolean];
}

export class InputSystem {
  private static keys: Set<string>;
  private static mouse: MouseData;

  private constructor() {}

  public static init() {
    if (InputSystem.keys) return;

    InputSystem.mouse = {
      position: [0,0],
      buttons:  [!!0, !!0, !!0],
    }

    InputSystem.keys = new Set<string>();
    document.addEventListener("keyup", (ev) => {
      InputSystem.keys.delete(ev.key)
    });


    document.addEventListener("keydown", (ev) => {
      InputSystem.keys.add(ev.key)
    });

    document.addEventListener("mousemove", (ev) => {
      InputSystem.mouse.position[0] = ev.x;
      InputSystem.mouse.position[1] = ev.y;
    })

  }

  public static isKeyDown(code: string) {
    return InputSystem.keys.has(code);
  }
}