/* ===================== V3.58 • PARTITURAS DO MÓDULO 1 (BÁSICO) INCLUÍDAS NO ANUAL E NO VITALÍCIO =====================
   Regra do Anderson (03/12/2026): quem comprou o plano Anual ou Vitalício (inclusive o Vitalício parcelado em dia)
   tem TODAS as partituras de nível Básico da Biblioteca liberadas desde o primeiro momento da compra, sem pagar avulso.
   Os módulos seguem a regra do app (vão abrindo conforme o aluno passa de fase). Primeiros clientes: Adão e Luiz (Vitalício). */
const PLANOS_PART_BASICO=['anual','vitalicio','parcelado'];
function partBasicoNoPlano(id){const u=curUser();if(!u||u.role==='owner'||!planActive()||!PLANOS_PART_BASICO.includes(u.plan))return false;
 const it=CAT_F.find(c=>c.id===id);return !!(it&&it.nivel==='Básico')}
{const a=temItem;temItem=function(id){return a(id)||partBasicoNoPlano(id)}}
{const a=origemItem;origemItem=function(id){const o=a(id);return o||(partBasicoNoPlano(id)?'Incluída no seu plano':null)}}
