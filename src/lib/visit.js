export const newVisit = () => ({
  id: Date.now().toString(36),
  data: { data: new Date().toISOString().slice(0, 10) },
  photos: {},
  signatureTecnico: '',
  signatureResponsavel: '',
  signature: '',
});
