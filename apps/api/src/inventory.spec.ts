import { nextBalance } from './inventory';
describe('stock invariant',()=>{
 it('adds inbound stock',()=>expect(nextBalance(5,'IN',3)).toBe(8));
 it('allows exact depletion',()=>expect(nextBalance(5,'OUT',5)).toBe(0));
 it('rejects overselling',()=>expect(()=>nextBalance(5,'OUT',6)).toThrow('Stock balance out of range'));
 it('rejects overflow',()=>expect(()=>nextBalance(2147483647,'IN',1)).toThrow());
});
