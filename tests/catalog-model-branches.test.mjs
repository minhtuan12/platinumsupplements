import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeCatalog, validateCatalog, validateCatalogShape, resolveCatalogReferences,
  stripCostPrice, validateMediaNumbers, publicMember,
} from '../lib/catalog-model.js';

const product = () => ({id:'p',name:'Protein',category:'Whey',flavors:[{id:'f',name:'Vanilla'}],variants:[{id:'v',sellingPrice:10}],attributeGroups:[{id:'g',name:'Color',values:[{id:'red',name:'Red'}]}]});

test('migration allocates collision-free IDs, handles repeated media URLs, and fills defaults', () => {
  const source = {media:[{id:'media-1',number:2,url:'/old'}], categories:[{id:'category-1',name:'Whey',active:true}], products:[{...product(),categoryId:'', image:'/new', images:['/new','/other'], flavorImages:{Vanilla:'/other'}}], promos:[{id:'p',applicableProductIds:undefined}]};
  const result = normalizeCatalog(source);
  assert.equal(result.media.length, 3);
  assert.deepEqual(result.media.map(m => m.number), [2,3,4]);
  assert.equal(result.products[0].categoryId,'category-1');
  assert.equal(result.promos[0].promoType,'shop');
  assert.deepEqual(result.promos[0].applicableProductIds,['p']);
  const unlinked = normalizeCatalog({categories:[],products:[product()]});
  assert.equal(unlinked.categories.length,1);
  assert.equal(normalizeCatalog({media:[],products:[]}).categories.length,0);
});

test('catalog validation covers malformed shape, duplicate records, refs, and bad prices', () => {
  assert.ok(validateCatalogShape(null).length);
  assert.ok(validateCatalogShape({products:'bad', media:[], categories:[]}).length);
  assert.ok(validateCatalogShape({products:[{name:2,images:[2], flavorImages:[], variants:[]}],media:[],categories:[]}).length);
  assert.ok(validateCatalogShape({products:[{flavorPrices:[]}],media:[],categories:[]}).length);

  const c = normalizeCatalog({products:[product()]});
  c.products[0].categoryId='missing';
  c.media.push({id:'archived',number:8,url:'/archived',archivedAt:'y'});
  c.products[0].imageId='archived';
  c.products[0].variants[0].sellingPrice=-1;
  c.products[0].variants[0].flavorPrices={Vanilla:-2};
  c.products[0].attributeGroups.push({id:'g',name:'Color',values:[{id:'red',name:'Red'}]});
  assert.ok(validateCatalog(c).length >= 5);

  const duplicate = {products:[],media:[{id:'a',number:1,url:'/a'},{id:'a',number:1,url:'/b'}],categories:[{id:'c',name:'X'},{id:'d',name:'x'}]};
  assert.ok(validateCatalog(duplicate).length >= 2);
  assert.ok(validateCatalog({products:[{name:'',variants:[],flavors:[]}],media:[],categories:[]}).length);
});

test('reference resolver tolerates missing references and preserves source immutability', () => {
  const input = {media:[],categories:[],products:[{imageId:'absent',imageIds:['absent'],flavorImageIds:{x:'absent'},categoryId:'absent'}]};
  const result = resolveCatalogReferences(input);
  assert.deepEqual(result.products[0].images,[]);
  assert.deepEqual(result.products[0].flavorImages,{});
  assert.equal('image' in result.products[0],false);
  assert.equal('images' in input.products[0],false);
});

test('helpers cover primitive and array inputs plus member owner labeling', () => {
  assert.deepEqual(stripCostPrice([1,{costPrice:4,keep:[{costPrice:5}]}]),[1,{keep:[{}]}]);
  assert.equal(publicMember({id:'x',role:'Owner Admin'}).name,'Chủ sở hữu');
  assert.equal(validateMediaNumbers([{id:'x',number:2}],[{id:'x',number:3}]),false);
  assert.equal(validateMediaNumbers([],[{id:'x',number:1}]),true);
});
