import { Dealer, DealerMonthlyData, CalculationResult, Location } from './types.js';
export declare function calculateBaseBruto(salary: number, globalTurnover: number, personalTurnover: number, coefGeneral: number, coefPersonal: number, targetBonus: number): number;
export declare function calculateTargetBonus(globalTurnover: number, target: number): number;
export declare function calculateBaseBonus(bruto: number, salary: number, vouchers: number): number;
export declare function calculateOverdueDeduction(overdueDebts: number, dealerCount: number): number;
export declare function calculateForAllDealers(dealers: Dealer[], monthlyDataMap: Map<number, DealerMonthlyData>, globalTurnover: number, target: number, month: string, year: number, locations: Location[], dealerCount?: number, overdueDebts?: number): CalculationResult[];
//# sourceMappingURL=calculator.d.ts.map