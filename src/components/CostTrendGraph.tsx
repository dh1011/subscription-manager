import React, { useMemo } from 'react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine
} from 'recharts';
import { Subscription } from '@/types';
import styles from './Charts.module.css';
import getSymbolFromCurrency from 'currency-symbol-map';
import { computeCostTrend } from '@/lib/costTrend';

interface CostTrendGraphProps {
    subscriptions: Subscription[];
    selectedPeriod: 'week' | 'month' | 'year';
    currency: string;
    showCurrencySymbol: boolean;
}

const CostTrendGraph: React.FC<CostTrendGraphProps> = ({
    subscriptions,
    selectedPeriod,
    currency,
    showCurrencySymbol
}) => {
    const data = useMemo(
        () => computeCostTrend(subscriptions, selectedPeriod),
        [subscriptions, selectedPeriod]
    );

    const formatCurrency = (val: number) => {
        if (showCurrencySymbol) {
            return `${getSymbolFromCurrency(currency) || '$'}${val.toFixed(0)}`;
        }
        return `${val.toFixed(0)} ${currency}`;
    };

    return (
        <div className={styles.chartCard}>
            <div className={styles.title}>
                Total Cost Trend ({selectedPeriod === 'year' ? 'Yearly' : selectedPeriod === 'week' ? 'Weekly' : 'Monthly'})
            </div>
            <div className={styles.graphWrapper}>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                        <XAxis
                            dataKey="name"
                            stroke="#9CA3AF"
                            tick={{ fill: '#9CA3AF', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis
                            stroke="#9CA3AF"
                            tick={{ fill: '#9CA3AF', fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={(val) => `${val}`}
                        />
                        <Tooltip
                            content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                    return (
                                        <div className={styles.customTooltip}>
                                            <p className={styles.tooltipLabel}>{payload[0].payload.key}</p>
                                            <p className={styles.tooltipValue}>
                                                {formatCurrency(payload[0].value as number)}
                                            </p>
                                        </div>
                                    );
                                }
                                return null;
                            }}
                        />
                        <Line
                            type="monotone"
                            dataKey="amount"
                            stroke="#6366f1"
                            strokeWidth={3}
                            dot={{ fill: '#6366f1', strokeWidth: 2 }}
                            activeDot={{ r: 8 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
};

export default CostTrendGraph;
