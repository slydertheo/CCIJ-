'use client';

import { formatMoney } from '@/lib/data';
import { useClient } from './ClientContext';
import { Icon } from '@/lib/icons';

export default function ClientKpis() {
  const { kpiTotal, kpiAttente, kpiConfirmee, kpiChf } = useClient();

  const items = [
    { icon: <Icon.ClipboardList size={20} />, cls: 'red',   val: kpiTotal,            label: 'Reservations au total'         },
    { icon: <Icon.Clock size={20} />,         cls: 'amber', val: kpiAttente,          label: 'En attente de confirmation'    },
    { icon: <Icon.CheckCircle size={20} />,   cls: 'green', val: kpiConfirmee,        label: 'Confirmees'                    },
    { icon: <Icon.CreditCard size={20} />,    cls: 'blue',  val: formatMoney(kpiChf), label: 'Montant total engage'          },
  ];

  return (
    <div className="kpi-row">
      {items.map((k, i) => (
        <div key={i} className="kpi-card">
          <div className={`kpi-icon ${k.cls}`}>{k.icon}</div>
          <div>
            <div className="kpi-val">{k.val}</div>
            <div className="kpi-label">{k.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
