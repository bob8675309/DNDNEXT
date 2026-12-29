// Data-only preview. No rule grants, visibility writes or combat commands.
const conditions = new Set(['poisoned','restrained']);
const exact = (row,keys) => {
  if (!row || Object.getPrototypeOf(row)!==Object.prototype ||
      Object.keys(row).length!==keys.length || !keys.every(k=>Object.hasOwn(row,k)))
    throw new TypeError('Unexpected preview fields');
};
const feet = n => Number.isSafeInteger(n) && n>=0 && n<=1000;
export function previewCreatorEffect(source, effect, context = {}) {
  exact(source,['kind','id']);
  if (!['spell','item'].includes(source.kind) || typeof source.id!=='string' || !source.id.trim())
    throw new TypeError('Missing source identity');
  const base={source:{...source},kind:effect?.kind,previewOnly:true};
  switch(effect?.kind) {
    case 'condition': {
      exact(effect,['kind','condition']);
      if (!conditions.has(effect.condition)) throw new TypeError('Unknown condition');
      const result={...base,condition:effect.condition};
      if (context && Object.keys(context).length===0) {
        exact(context,[]);
        return {...result,status:'needs-immunity-check'};
      }
      exact(context,['immuneConditions']);
      const list=context.immuneConditions;
      if (!Array.isArray(list) || Array.from(list).some(v=>!conditions.has(v)))
        throw new TypeError('Expected reviewed immunity list');
      return {...result,status:list.includes(effect.condition)?'immune':'eligible'};
    }
    case 'light': {
      exact(context,[]);
      exact(effect,['kind','brightFeet','additionalDimFeet']);
      const {brightFeet,additionalDimFeet}=effect;
      const outerFeet=brightFeet+additionalDimFeet;
      if (!feet(brightFeet)||!feet(additionalDimFeet)||!feet(outerFeet)||outerFeet===0)
        throw new RangeError('Invalid preview radii');
      return {...base,brightFeet,outerFeet};
    }
    case 'reveal':
      exact(context,[]);
      exact(effect,['kind']);
      return {...base,status:'needs-visibility-review'};
    default: throw new TypeError('Unsupported preview effect');
  }
}
