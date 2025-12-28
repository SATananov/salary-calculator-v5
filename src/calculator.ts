import { Dealer, DealerMonthlyData, CalculationResult, Location } from './types.js';

// Коефициент за изравняване на бонусите (30% от разликата над базата)
const EQUALIZATION_COEFFICIENT = 0.3;

// Процент удръжка от просрочени (10%)
const OVERDUE_DEDUCTION_RATE = 0.1;

// Изчисляване на бруто заплата (без изравняване)
export function calculateBaseBruto(
    salary: number,
    globalTurnover: number,
    personalTurnover: number,
    coefGeneral: number,
    coefPersonal: number,
    targetBonus: number
): number {
    const bruto = salary + (globalTurnover * coefGeneral) + (personalTurnover * coefPersonal) + targetBonus;
    return Math.round(bruto * 100) / 100;
}

// Изчисляване на бонус таргет
export function calculateTargetBonus(globalTurnover: number, target: number): number {
    if (target <= 0) return 0;
    
    const percentage = (globalTurnover / target) * 100;
    
    if (percentage >= 100) {
        const aboveTarget = percentage - 100;
        const bonus = aboveTarget * 0.5;
        return Math.round(bonus * 100) / 100;
    }
    
    return 0;
}

// Изчисляване на базов бонус (преди изравняване)
export function calculateBaseBonus(bruto: number, salary: number, vouchers: number): number {
    const bonus = bruto - salary - vouchers;
    return Math.round(bonus * 100) / 100;
}

// Изчисляване на удръжка от просрочени
export function calculateOverdueDeduction(overdueDebts: number, dealerCount: number): number {
    if (overdueDebts <= 0 || dealerCount <= 0) return 0;
    
    const sharePerDealer = overdueDebts / dealerCount;
    const deduction = sharePerDealer * OVERDUE_DEDUCTION_RATE;
    return Math.round(deduction * 100) / 100;
}

// Изчисляване за всички дилъри с изравняване на бонусите
export function calculateForAllDealers(
    dealers: Dealer[],
    monthlyDataMap: Map<number, DealerMonthlyData>,
    globalTurnover: number,
    target: number,
    month: string,
    year: number,
    locations: Location[],
    dealerCount: number = 0,
    overdueDebts: number = 0
): CalculationResult[] {
    const targetBonus = calculateTargetBonus(globalTurnover, target);
    const overdueDeduction = calculateOverdueDeduction(overdueDebts, dealerCount > 0 ? dealerCount : dealers.length);
    
    // Стъпка 1: Изчисляване на базовите бонуси за всички дилъри
    const dealerBonuses: { dealer: Dealer; monthlyData: DealerMonthlyData; baseBonus: number; baseBruto: number }[] = [];
    
    for (const dealer of dealers) {
        const monthlyData = monthlyDataMap.get(dealer.id);
        
        if (monthlyData) {
            const baseBruto = calculateBaseBruto(
                monthlyData.salary,
                globalTurnover,
                monthlyData.personalTurnover,
                dealer.coefGeneral,
                dealer.coefPersonal,
                targetBonus
            );
            
            const baseBonus = calculateBaseBonus(baseBruto, monthlyData.salary, monthlyData.vouchers);
            
            dealerBonuses.push({ dealer, monthlyData, baseBonus, baseBruto });
        }
    }
    
    // Стъпка 2: Намиране на минималния бонус (базата)
    const minBonus = dealerBonuses.length > 0 
        ? Math.min(...dealerBonuses.map(d => d.baseBonus))
        : 0;
    
    // Стъпка 3: Изчисляване на изравнените бонуси
    const results: CalculationResult[] = [];
    
    for (const { dealer, monthlyData, baseBonus, baseBruto } of dealerBonuses) {
        // Изравнен бонус = База + (Личен бонус - База) × коефициент
        const adjustedBonus = minBonus + (baseBonus - minBonus) * EQUALIZATION_COEFFICIENT;
        const adjustedBonusRounded = Math.round(adjustedBonus * 100) / 100;
        
        // Финален бонус = Изравнен бонус - Удръжка просрочени
        const finalBonus = Math.max(0, adjustedBonusRounded - overdueDeduction);
        const finalBonusRounded = Math.round(finalBonus * 100) / 100;
        
        // Бруто = Заплата + Ваучери + Финален бонус
        const bruto = monthlyData.salary + monthlyData.vouchers + finalBonusRounded;
        const brutoRounded = Math.round(bruto * 100) / 100;
        
        // Намиране на името на обекта
        const location = locations.find(l => l.id === dealer.locationId);
        const locationName = location ? `${location.name} (${location.city})` : 'Неизвестен';
        
        results.push({
            name: dealer.name,
            locationName,
            month,
            year,
            salary: monthlyData.salary,
            globalTurnover,
            personalTurnover: monthlyData.personalTurnover,
            coefGeneral: dealer.coefGeneral,
            coefPersonal: dealer.coefPersonal,
            vouchers: monthlyData.vouchers,
            targetBonus,
            overdueDeduction,
            adjustedBonus: adjustedBonusRounded,
            bruto: brutoRounded,
            bonus: finalBonusRounded
        });
    }
    
    // Сортиране по име
    results.sort((a, b) => a.name.localeCompare(b.name));
    
    return results;
}
