import { useState } from 'react';
import { templateApi } from '../lib/storage.js';
import { DEFAULT_TEMPLATE } from '../config/defaultTemplate.js';

const removeOldObservationsRow = (template) =>
  template
    .replace(/<tr>\s*<td>Observações gerais<\/td>\s*<td>\{\{\s*obsg\s*\}\}\s*<\/td>\s*<\/tr>/gi, '{{obsg}}')
    .replace(/-?\s*\*\*Observações gerais:\*\*\s*\{\{\s*obsg\s*\}\}\s*/gi, '{{obsg}}')
    .replace(/Observações gerais\s*<br>\s*\{\{\s*obsg\s*\}\}/gi, '{{obsg}}')
    .replace(/- \*\*Substituição de equipamento:\*\* \{\{\s*subst\s*\}\} \{\{\s*substEq\s*\}\}/gi,
      '- **Necessita substituição de equipamento:** {{subst}}\n- **Equipamento para substituição:** {{substEq}}')
    .replace(/<tr>\s*<td>Substituição de equipamento<\/td>\s*<td>\{\{\s*subst\s*\}\}\s*\{\{\s*substEq\s*\}\}\s*<\/td>\s*<\/tr>/gi,
      '<tr><td>Necessita substituição de equipamento</td><td>{{subst}}</td></tr>\n<tr><td>Equipamento para substituição</td><td>{{substEq}}</td></tr>');

export function useTemplate() {
  const [template, setTemplate] = useState(() => {
    const saved = templateApi.load(DEFAULT_TEMPLATE);
    const migrated = removeOldObservationsRow(saved);
    if (migrated !== saved) templateApi.save(migrated);
    return migrated;
  });
  const update = (tpl) => { setTemplate(tpl); templateApi.save(tpl); };
  const reset = () => { templateApi.reset(); setTemplate(DEFAULT_TEMPLATE); };
  return { template, update, reset };
}
