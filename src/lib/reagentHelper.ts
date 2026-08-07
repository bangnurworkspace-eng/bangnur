import { Item } from '../types';

export const getDaysToExpiry = (dateStr?: string | null): number | null => {
  if (!dateStr) return null;
  const expiry = new Date(dateStr).getTime();
  const now = new Date().getTime();
  return Math.ceil((expiry - now) / (1000 * 3600 * 24));
};

export const getReagentStatus = (item: Item) => {
  if (item.stock === 0) return { label: 'Habis', color: 'bg-red-100 text-red-700 border-red-200' };
  if (item.stock <= item.minStock) return { label: 'Menipis', color: 'bg-amber-100 text-amber-700 border-amber-200' };
  return { label: 'Tersedia', color: 'bg-green-100 text-green-700 border-green-200' };
};

export const calculateReagentDashboard = (items: Item[]) => {
  const reagents = items.filter(i => (i.categoryName || '').toLowerCase().includes('reagen'));

  let totalJenis = reagents.length;
  let tersedia = 0;
  let menipis = 0;
  let habis = 0;
  let akanExpired = 0;
  let expired = 0;

  const warnings: { type: string, msg: string }[] = [];

  reagents.forEach(item => {
    // Check expiration first
    const daysToExpiry = getDaysToExpiry(item.expirationDate);
    let warningAdded = false;

    if (daysToExpiry !== null && daysToExpiry < 0) {
      expired++;
      warnings.push({ type: 'danger', msg: `${item.name} sudah KEDALUWARSA!` });
      warningAdded = true;
    } else if (daysToExpiry !== null && daysToExpiry <= 90) {
      akanExpired++;
      if (!warningAdded) {
        warnings.push({ type: 'warning', msg: `${item.name} kedaluwarsa dalam ${daysToExpiry} hari.` });
        warningAdded = true;
      }
    }

    // Check stock status
    const status = getReagentStatus(item).label;
    if (status === 'Habis') {
      habis++;
      if (!warningAdded) {
        warnings.push({ type: 'danger', msg: `Stok ${item.name} habis!` });
        warningAdded = true;
      }
    } else if (status === 'Menipis') {
      menipis++;
      if (!warningAdded) {
        warnings.push({ type: 'warning', msg: `Stok ${item.name} menipis (${item.stock} ${item.unit}).` });
        warningAdded = true;
      }
    } else {
      tersedia++;
    }
  });

  const chartData = [
    { name: 'Tersedia', value: tersedia, fill: '#22c55e' },
    { name: 'Menipis', value: menipis, fill: '#f59e0b' },
    { name: 'Habis', value: habis, fill: '#ef4444' }
  ];

  return {
    totalJenis,
    tersedia,
    menipis,
    habis,
    akanExpired,
    expired,
    warnings,
    chartData,
    tableData: reagents
  };
};
