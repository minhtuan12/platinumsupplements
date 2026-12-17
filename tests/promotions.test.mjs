import test from 'node:test';
import assert from 'node:assert/strict';
import {promotionDiscount,promotionStats} from '../lib/promotions.js';
test('scopes and clamp discounts',()=>{const items=[{productId:'a',price:100,qty:2},{productId:'b',price:50,qty:1}];assert.equal(promotionDiscount({active:true,discountPercent:10,applicableProductIds:['a']},items),20);assert.equal(promotionDiscount({active:true,discountAmount:500,applicableProductIds:['a']},items),200);assert.equal(promotionDiscount({active:true,discountPercent:10,applicableProductIds:[]},items),0);});
test('reports exclude refunds and match case',()=>assert.deepEqual(promotionStats({code:'ABC'},[{promoCode:'abc',total:100},{promoCode:'ABC',total:50},{promoCode:'ABC',total:20,status:'Hoàn tiền'}]),{count:2,revenue:150}));
