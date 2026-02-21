'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import MarkoSearch from '@/components/MarkoSearch';
import MarkoModal from '@/components/MarkoModal';

export default function BillingPage() {
    const [isMarkoModalOpen, setIsMarkoModalOpen] = useState(false);

    const invoices = [
        { date: 'Feb 15, 2026', desc: 'Pro Plan - Monthly', amount: '$99.00', status: 'Paid' },
        { date: 'Jan 15, 2026', desc: 'Pro Plan - Monthly', amount: '$99.00', status: 'Paid' },
        { date: 'Dec 15, 2025', desc: 'Pro Plan - Monthly', amount: '$99.00', status: 'Paid' },
        { date: 'Nov 15, 2025', desc: 'Basic Plan - Monthly', amount: '$49.00', status: 'Paid' },
        { date: 'Oct 15, 2025', desc: 'Basic Plan - Monthly', amount: '$49.00', status: 'Paid' },
    ];

    const usageItems = [
        { label: 'Marko AI Queries', used: 847, limit: 2000, unit: 'queries' },
        { label: 'Connected Sources', used: 8, limit: 20, unit: 'sources' },
        { label: 'Team Members', used: 3, limit: 10, unit: 'members' },
        { label: 'Report Exports', used: 23, limit: 100, unit: 'exports' },
    ];

    return (
        <div className="app-container">
            <Sidebar />

            <main className="main-content">
                <TopBar>
                    <MarkoSearch onOpenModal={() => setIsMarkoModalOpen(true)} />
                </TopBar>

                <div className="page-content">
                    <div className="page-header">
                        <h1 className="page-title">Billing & Subscription</h1>
                        <p className="page-subtitle">
                            Manage your VikDash subscription, view invoices, and track usage.
                        </p>
                    </div>

                    {/* Current Plan Card */}
                    <div className="card" style={{ marginBottom: '24px', position: 'relative', overflow: 'hidden' }}>
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            right: 0,
                            width: '200px',
                            height: '200px',
                            background: 'radial-gradient(circle at top right, rgba(255, 0, 0, 0.08), transparent 70%)',
                            pointerEvents: 'none',
                        }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                    Current Plan
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                                    <div style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        padding: '8px 20px',
                                        background: 'var(--gradient-ai)',
                                        borderRadius: '20px',
                                        color: 'white',
                                        fontWeight: 700,
                                        fontSize: '16px',
                                    }}>
                                        🚀 Pro Plan
                                    </div>
                                    <span style={{
                                        padding: '4px 10px',
                                        background: 'rgba(0, 200, 117, 0.15)',
                                        color: 'var(--chart-positive)',
                                        borderRadius: '12px',
                                        fontSize: '12px',
                                        fontWeight: 600,
                                    }}>
                                        Active
                                    </span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '36px', fontWeight: 700, color: 'var(--text-primary)' }}>$99</span>
                                    <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>/month</span>
                                </div>
                                <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
                                    Next billing date: <strong style={{ color: 'var(--text-primary)' }}>March 15, 2026</strong>
                                </p>
                                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                    Payment method: •••• •••• •••• 4242 (Visa)
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn btn-secondary">Change Plan</button>
                                <button className="btn btn-primary">Upgrade to Max</button>
                            </div>
                        </div>
                    </div>

                    {/* Usage Overview */}
                    <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
                        Usage This Period
                    </h2>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: '16px',
                        marginBottom: '32px',
                    }}>
                        {usageItems.map((item) => (
                            <div key={item.label} className="card" style={{ padding: '20px' }}>
                                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                                    {item.label}
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '8px' }}>
                                    <span style={{
                                        fontSize: '24px',
                                        fontWeight: 700,
                                        color: (item.used / item.limit) > 0.8
                                            ? 'var(--chart-warning)'
                                            : 'var(--text-primary)',
                                    }}>
                                        {item.used.toLocaleString()}
                                    </span>
                                    <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                                        / {item.limit.toLocaleString()}
                                    </span>
                                </div>
                                <div className="usage-bar">
                                    <div
                                        className="usage-fill"
                                        style={{
                                            width: `${Math.min((item.used / item.limit) * 100, 100)}%`,
                                            background: (item.used / item.limit) > 0.8
                                                ? 'var(--chart-warning)'
                                                : 'var(--accent-primary)',
                                        }}
                                    />
                                </div>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                                    {item.limit - item.used} {item.unit} remaining
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Payment Method */}
                    <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
                        Payment Method
                    </h2>
                    <div className="card" style={{ marginBottom: '32px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{
                                    width: '48px',
                                    height: '32px',
                                    background: 'linear-gradient(135deg, #1A1F71, #4B6CB7)',
                                    borderRadius: '6px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    letterSpacing: '0.5px',
                                }}>
                                    VISA
                                </div>
                                <div>
                                    <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                        Visa ending in 4242
                                    </div>
                                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                        Expires 12/2028
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '12px' }}>
                                    Update
                                </button>
                                <button className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '12px' }}>
                                    + Add New
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Billing History */}
                    <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '16px' }}>
                        Billing History
                    </h2>
                    <div className="card">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Description</th>
                                    <th>Amount</th>
                                    <th>Status</th>
                                    <th>Invoice</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invoices.map((inv, idx) => (
                                    <tr key={idx}>
                                        <td>{inv.date}</td>
                                        <td>{inv.desc}</td>
                                        <td style={{ fontWeight: 600 }}>{inv.amount}</td>
                                        <td>
                                            <span style={{
                                                padding: '3px 10px',
                                                background: 'rgba(0, 200, 117, 0.15)',
                                                color: 'var(--chart-positive)',
                                                borderRadius: '12px',
                                                fontSize: '12px',
                                                fontWeight: 600,
                                            }}>
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td>
                                            <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '11px' }}>
                                                Download PDF
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Danger Zone */}
                    <div className="card" style={{ marginTop: '32px', borderColor: 'rgba(255, 99, 71, 0.2)' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--chart-warning)', marginBottom: '12px' }}>
                            Cancel Subscription
                        </h3>
                        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '16px', maxWidth: '600px' }}>
                            If you cancel, your plan will remain active until the end of the current billing period (March 15, 2026).
                            After that, your account will be downgraded to the Free plan.
                        </p>
                        <button className="btn" style={{
                            background: 'transparent',
                            border: '1px solid var(--chart-warning)',
                            color: 'var(--chart-warning)',
                        }}>
                            Cancel Subscription
                        </button>
                    </div>
                </div>
            </main>

            <MarkoModal
                isOpen={isMarkoModalOpen}
                onClose={() => setIsMarkoModalOpen(false)}
            />
        </div>
    );
}
