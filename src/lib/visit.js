export const newVisit = () => ({
  id: Date.now().toString(36),
  data: {
    data: new Date().toISOString().slice(0, 10),
    inventario: [{
      tipo: '',
      patrimonio: '',
      marcaModelo: '',
      numeroSerie: '',
      localSetor: '',
      ip: '',
      status: '',
      acaoObs: '',
    }],
    checklists: {},
  },
  photos: {},
  signatureTecnico: '',
  signatureResponsavel: '',
  signature: '',
});
