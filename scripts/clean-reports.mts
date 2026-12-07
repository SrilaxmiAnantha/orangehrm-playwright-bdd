// Deletes generated report output but keeps reports/.gitkeep.
import { rmSync } from 'node:fs';

for (const folder of ['json', 'html', 'traces', 'videos']) {
  rmSync(`reports/${folder}`, { recursive: true, force: true });
}
console.log('Report folders cleaned.');
