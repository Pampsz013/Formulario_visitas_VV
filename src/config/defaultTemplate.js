// Modelo padrão em Markdown. HTML continua disponível para quem precisar de personalização avançada.
export const DEFAULT_TEMPLATE = `# Relatório de manutenção preventiva

- **Unidade:** {{unidade}}
- **Data:** {{data}}
- **Técnico responsável:** {{tecnico}}
- **Chegada / saída:** {{chegada}} / {{saida}}
- **Acompanhante da unidade:** {{acomp}}
- **Milvus no celular corporativo:** {{milCel}}

{{secoes}}

## Pendências e encerramento

- **Pendências / ações:** {{pend}}
- **Pendência corrigida:** {{corr}}
- **Motivo:** {{motivo}}
- **Situação da unidade:** {{sit}}
- **Necessita substituição de equipamento:** {{subst}}
- **Equipamento para substituição:** {{substEq}}

{{obsg}}

{{fotos:pend}}

## Assinaturas

{{assinatura}}
`;
