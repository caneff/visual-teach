// The component folders are the only list of components.
import { readdirSync, existsSync } from "fs";
import { join } from "path";

export const componentsDir = join(
  import.meta.dirname,
  "../skills/visual-teach/assets/components"
);

export const components = readdirSync(componentsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

export const jsComponents = components.filter((name) =>
  existsSync(join(componentsDir, name, `${name}.js`))
);
