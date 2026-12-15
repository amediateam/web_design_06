// TODO: inferred from build — independent scene model based on visible narrative.
export const scenes = Object.freeze([
  {id:'people',title:'People at a glance',detail:'A small group stays accessible above your work.'},
  {id:'voice',title:'Voice note',detail:'A simulated voice note becomes a text preview.'},
  {id:'file',title:'File handoff',detail:'A file is placed into a conversation.'},
  {id:'note',title:'Quick message',detail:'A short message appears in the conversation.'},
  {id:'call',title:'Video call',detail:'Choose a person or the entire group.'},
  {id:'record',title:'Screen recording',detail:'A recording preview appears in the conversation.'},
  {id:'task',title:'Reminder',detail:'Mark a demonstration task as complete.'},
  {id:'folder',title:'Shared folder',detail:'Preview sample files from a conversation.'},
]);
export function sceneIndex(progress,count=scenes.length) {
  if (!Number.isFinite(progress)||!Number.isInteger(count)||count<1) return 0;
  return Math.min(count-1,Math.max(0,Math.floor(progress*count)));
}
