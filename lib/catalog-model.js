/** Pure, additive catalog migration. Existing records and unknown fields survive. */
export function normalizeCatalog(input) {
 const c=structuredClone(input); c.media??=[];c.categories??=[];
 const id=(prefix,items)=>{let n=1;while(items.some(x=>x.id===`${prefix}-${n}`))n++;return `${prefix}-${n}`;};
 let number=Math.max(0,...c.media.map(x=>Number(x.number)||0));
 const image=url=>{if(typeof url!=='string'||!url)return undefined;let asset=c.media.find(x=>x.url===url);if(!asset){asset={id:id('media',c.media),number:++number,url,name:'',createdAt:null};c.media.push(asset);}return asset.id;};
 for(const p of c.products||[]){
  if(!p.categoryId&&p.category){let cat=c.categories.find(x=>x.name.trim().toLowerCase()===p.category.trim().toLowerCase());if(!cat){cat={id:id('category',c.categories),name:p.category.trim(),active:true};c.categories.push(cat);}p.categoryId=cat.id;}
  const visit=o=>{if(!o||typeof o!=='object')return;if(Array.isArray(o)){o.forEach(visit);return;}if(o.image&&!o.imageId)o.imageId=image(o.image);if(Array.isArray(o.images)&&!o.imageIds)o.imageIds=o.images.map(image).filter(Boolean);if(o.flavorImages){o.flavorImageIds??={};for(const [key,url] of Object.entries(o.flavorImages))o.flavorImageIds[key]??=image(url);}for(const [k,v] of Object.entries(o))if(!['imageIds','flavorImageIds'].includes(k))visit(v);};visit(p);
 }
 for(const promo of c.promos||[]){promo.promoType??='shop';promo.productIds??=(c.products||[]).map(p=>p.id);}
 return c;
}
export function stripCostPrice(value){if(Array.isArray(value))return value.map(stripCostPrice);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([key])=>key!=='costPrice').map(([k,v])=>[k,stripCostPrice(v)]));return value;}
export function validateCatalog(c){
 const errors=[],media=new Map((c.media||[]).map(x=>[x.id,x])),categories=new Set((c.categories||[]).map(x=>x.id));
 const unique=(rows,key,label)=>{const seen=new Set();for(const row of rows){const value=String(row[key]??'').trim().toLowerCase();if(!value||seen.has(value))errors.push(`${label}: ${key} thiếu hoặc trùng.`);seen.add(value);}};
 unique(c.media||[],'id','Ảnh');unique(c.media||[],'number','Ảnh');unique(c.categories||[],'id','Danh mục');unique(c.categories||[],'name','Danh mục');
 for(const m of c.media||[])if(!Number.isSafeInteger(m.number)||m.number<1||typeof m.url!=='string'||!m.url)errors.push('Ảnh không hợp lệ.');
 const visit=o=>{if(!o||typeof o!=='object')return;for(const [k,v] of Object.entries(o)){if(k==='imageId'&&v&&(!media.has(v)||media.get(v).archivedAt))errors.push('Ảnh tham chiếu không tồn tại hoặc đã lưu trữ.');if(k==='imageIds')for(const ref of v||[])visit({imageId:ref});if(k==='flavorImageIds')for(const ref of Object.values(v||{}))visit({imageId:ref});if(['sellingPrice','costPrice'].includes(k)&&v!==undefined&&v!==''&&(!Number.isFinite(Number(v))||Number(v)<0))errors.push('Giá không hợp lệ.');if(k==='flavorPrices')for(const price of Object.values(v||{}))if(price!==''&&price!=null&&(!Number.isFinite(Number(price))||Number(price)<0))errors.push('Giá override không hợp lệ.');visit(v);}};
 for(const p of c.products||[]){if(!p.name?.trim()||!Array.isArray(p.variants)||!p.variants.length)errors.push('Sản phẩm cần tên và size.');if(p.categoryId&&!categories.has(p.categoryId))errors.push('Danh mục tham chiếu không tồn tại.');unique(p.attributeGroups||[],'name','Thuộc tính');unique(p.attributeGroups||[],'id','Thuộc tính');for(const g of p.attributeGroups||[]){unique(g.values||[],'name','Giá trị');unique(g.values||[],'id','Giá trị');}visit(p);}
 return errors;
}
