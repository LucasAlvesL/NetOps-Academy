import { GuidedTask } from '../../../learning/mission.model';

/** Lower-case, trimmed, single-spaced: how typed commands are compared. */
export function normalizeCommand(line: string): string {
  return line.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Whether a command run on a device completes a guided task (exact command or an accepted alias). */
export function completesTask(task: GuidedTask, device: string, line: string): boolean {
  if (device !== task.device) return false;
  const typed = normalizeCommand(line);
  return [task.command, ...(task.accept ?? [])].some((c) => normalizeCommand(c) === typed);
}

function program(line: string): string {
  return normalizeCommand(line).split(' ')[0] ?? '';
}

/**
 * Why a command that looks like the current task did not complete it (rich text), or null.
 * Unrelated commands get no nudge, so students can explore freely.
 */
export function taskNudge(task: GuidedTask, device: string, line: string): string | null {
  if (completesTask(task, device, line)) return null;
  const forms = [task.command, ...(task.accept ?? [])];
  if (!forms.some((c) => program(c) === program(line))) return null;
  if (device !== task.device) {
    return `That ran on **${device}**. This step needs **${task.device}**: switch the console to it, then run the command again.`;
  }
  return `Almost. This step needs exactly \`${task.command}\`. Click the command above to put it in the console.`;
}
