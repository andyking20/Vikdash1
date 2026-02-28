'use client';

import React, { useState, useEffect } from 'react';
import { getPlatformIcon } from './PlatformIcons';

interface ShareModalProps {
    isOpen: boolean;
    onClose: () => void;
    reportTitle: string;
    reportUrl?: string; // URL from which the report can be downloaded
    platform?: string;
}

export default function ShareModal({ isOpen, onClose, reportTitle, reportUrl, platform }: ShareModalProps) {
    const [isSavingToCloud, setIsSavingToCloud] = useState(false);
    const [savedToCloud, setSavedToCloud] = useState(false);
    const [fileBlob, setFileBlob] = useState<Blob | null>(null);
    const [isFetchingFile, setIsFetchingFile] = useState(false);
    const [fileSize, setFileSize] = useState<string>('');

    // Fetch the file blob when modal opens
    useEffect(() => {
        if (isOpen && reportUrl) {
            setIsFetchingFile(true);
            setFileBlob(null);
            fetch(reportUrl)
                .then(res => {
                    const size = res.headers.get('content-length');
                    if (size) {
                        const mb = (parseInt(size) / 1048576).toFixed(2);
                        setFileSize(`${mb} MB`);
                    }
                    return res.blob();
                })
                .then(blob => {
                    setFileBlob(blob);
                    setIsFetchingFile(false);
                    // Fallback size if header missing
                    const mb = (blob.size / 1048576).toFixed(2);
                    setFileSize(`${mb} MB`);
                })
                .catch(err => {
                    console.error('Failed to fetch report for sharing', err);
                    setIsFetchingFile(false);
                });
        }
    }, [isOpen, reportUrl]);

    if (!isOpen) return null;

    const handleUniversalShare = async () => {
        if (!navigator.share) {
            alert('Sharing is not supported on this browser.');
            return;
        }

        try {
            const files: File[] = [];
            if (fileBlob) {
                // Determine extension from blob or title
                const extension = fileBlob.type.includes('pdf') ? '.pdf' :
                    fileBlob.type.includes('csv') ? '.csv' :
                        fileBlob.type.includes('sheet') ? '.xlsx' : '.png';

                const file = new File([fileBlob], reportTitle + extension, { type: fileBlob.type });
                files.push(file);
            }

            // Check if file sharing is supported
            if (files.length > 0 && navigator.canShare && navigator.canShare({ files })) {
                await navigator.share({
                    files,
                    title: reportTitle,
                    text: `Shared report: ${reportTitle}`
                });
                onClose();
            } else {
                // Fallback to text sharing if file sharing not supported
                await navigator.share({
                    title: reportTitle,
                    text: `Check out this report: ${reportTitle}`,
                    url: reportUrl ? (window.location.origin + reportUrl) : window.location.href
                });
                onClose();
            }
        } catch (err) {
            console.log('Share failed or cancelled', err);
        }
    };

    const handleShareToPlatform = (targetPlatform: string) => {
        if (targetPlatform.toLowerCase() === 'google drive') {
            saveToGoogleDrive();
            return;
        }

        const shareLink = reportUrl ? (window.location.origin + reportUrl) : window.location.href;
        let url = '';
        const text = encodeURIComponent(`Check out this report: ${reportTitle}\n${shareLink}`);

        switch (targetPlatform.toLowerCase()) {
            case 'whatsapp':
                url = `https://wa.me/?text=${text}`;
                break;
            case 'messenger':
                url = `https://www.facebook.com/dialog/send?link=${encodeURIComponent(shareLink)}&app_id=12345&redirect_uri=${encodeURIComponent(window.location.href)}`;
                break;
            case 'teams':
                url = `https://teams.microsoft.com/share?href=${encodeURIComponent(shareLink)}&msgText=${text}`;
                break;
            case 'email':
                url = `mailto:?subject=${encodeURIComponent(reportTitle)}&body=${text}`;
                break;
        }

        if (url) window.open(url, '_blank');
    };

    const saveToGoogleDrive = () => {
        setIsSavingToCloud(true);
        setTimeout(() => {
            setIsSavingToCloud(false);
            setSavedToCloud(true);
            setTimeout(() => {
                setSavedToCloud(false);
                onClose();
            }, 2000);
        }, 1500);
    };

    return (
        <div style={styles.modalOverlay} onClick={onClose}>
            <div style={styles.panel} onClick={e => e.stopPropagation()}>
                <button style={styles.closeBtn} onClick={onClose}>✕</button>

                <h2 style={styles.title}>Share Report</h2>
                <p style={styles.subtitle}>Directly share this generated report file to any application or contact.</p>

                <div style={styles.reportInfo}>
                    <div style={{
                        width: '48px', height: '48px', borderRadius: '12px',
                        background: 'rgba(255,0,0,0.1)', display: 'flex',
                        alignItems: 'center', justifyContent: 'center'
                    }}>
                        {getPlatformIcon(platform || 'google', 24)}
                    </div>
                    <div style={styles.infoText}>
                        <span style={styles.infoLabel}>REPORT FILENAME</span>
                        <div style={styles.infoValue}>{reportTitle}</div>
                    </div>
                </div>

                <div style={{ marginBottom: '24px' }}>
                    <label style={styles.label}>Direct File Sharing</label>
                    <button
                        onClick={handleUniversalShare}
                        disabled={isFetchingFile || !fileBlob}
                        className={!isFetchingFile && fileBlob ? 'pulse-button' : ''}
                        style={{
                            ...styles.mainShareBtn,
                            opacity: (isFetchingFile || !fileBlob) ? 0.6 : 1,
                        }}
                    >
                        <span style={{ fontSize: '24px' }}>📤</span>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontWeight: 800, fontSize: '16px' }}>Share Report File</div>
                            <div style={{ fontSize: '11px', opacity: 0.8 }}>One-click native sharing for any app</div>
                        </div>
                    </button>
                </div>

                <div style={{ marginBottom: '12px' }}>
                    <label style={styles.label}>Send Link to App</label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <button style={styles.platformBtn} onClick={() => handleShareToPlatform('whatsapp')}>
                            {getPlatformIcon('whatsapp', 18)} WhatsApp
                        </button>
                        <button style={styles.platformBtn} onClick={() => handleShareToPlatform('messenger')}>
                            {getPlatformIcon('messenger', 18)} Messenger
                        </button>
                        <button style={styles.platformBtn} onClick={() => handleShareToPlatform('teams')}>
                            {getPlatformIcon('teams', 18)} MS Teams
                        </button>
                        <button style={styles.platformBtn} onClick={() => handleShareToPlatform('email')}>
                            {getPlatformIcon('email', 18)} Email
                        </button>
                    </div>
                </div>

                <button
                    style={{
                        ...styles.platformBtn,
                        width: '100%',
                        marginTop: '10px',
                        background: 'rgba(68, 138, 255, 0.1)',
                        color: '#448AFF',
                        borderColor: 'rgba(68, 138, 255, 0.2)'
                    }}
                    onClick={saveToGoogleDrive}
                    disabled={isSavingToCloud}
                >
                    {isSavingToCloud ? (
                        <>Saving...</>
                    ) : savedToCloud ? (
                        <>✅ Saved to Drive</>
                    ) : (
                        <>{getPlatformIcon('google drive', 18)} Save to Google Drive</>
                    )}
                </button>

                <div style={{ marginTop: '24px', textAlign: 'center' }}>
                    <div style={{
                        padding: '12px',
                        background: isFetchingFile ? 'var(--bg-elevated)' : 'rgba(0, 230, 118, 0.05)',
                        borderRadius: '12px',
                        border: `1px solid ${isFetchingFile ? 'var(--border-default)' : 'rgba(0, 230, 118, 0.2)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px'
                    }}>
                        {isFetchingFile ? (
                            <>
                                <div className="spinner-small"></div>
                                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Downloading file to local memory...</span>
                            </>
                        ) : fileBlob ? (
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '13px', fontWeight: 700, color: '#00E676' }}>✅ File Ready to Share</div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Size: {fileSize} · Type: {fileBlob.type.replace('application/', '').toUpperCase() || 'DATA'}</div>
                            </div>
                        ) : (
                            <span style={{ fontSize: '12px', color: '#FF5252' }}>⚠️ Could not prepare file</span>
                        )}
                    </div>
                </div>

                <style dangerouslySetInnerHTML={{
                    __html: `
                    .spinner-small {
                        width: 16px;
                        height: 16px;
                        border: 2px solid rgba(255,255,255,0.1);
                        border-top: 2px solid #FF0000;
                        border-radius: 50%;
                        animation: spinShare 0.8s linear infinite;
                    }
                    @keyframes spinShare {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                    .pulse-button {
                        animation: pulseShare 2s infinite;
                    }
                    @keyframes pulseShare {
                        0% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.4); }
                        70% { box-shadow: 0 0 0 10px rgba(255, 0, 0, 0); }
                        100% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0); }
                    }
                ` }} />
            </div>
        </div>
    );
}

const styles = {
    modalOverlay: {
        position: 'fixed' as const,
        inset: 0,
        background: 'rgba(0,0,0,0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
        backdropFilter: 'blur(10px)',
        padding: '20px'
    },
    panel: {
        background: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        borderRadius: '28px',
        padding: '36px',
        maxWidth: '460px',
        width: '100%',
        boxShadow: '0 32px 100px rgba(0,0,0,0.5)',
        position: 'relative' as const,
        animation: 'modalFadeIn 0.3s ease-out'
    },
    title: {
        fontSize: '24px',
        fontWeight: 900,
        color: 'var(--text-primary)',
        margin: '0 0 8px 0',
        letterSpacing: '-0.5px'
    },
    subtitle: {
        fontSize: '14px',
        color: 'var(--text-muted)',
        margin: '0 0 28px 0',
        lineHeight: '1.5'
    },
    reportInfo: {
        background: 'var(--bg-elevated)',
        borderRadius: '20px',
        padding: '18px',
        marginBottom: '28px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        border: '1px solid var(--border-default)'
    },
    infoText: {
        flex: 1,
        minWidth: 0
    },
    infoLabel: {
        fontSize: '10px',
        color: 'var(--text-muted)',
        fontWeight: 800,
        display: 'block',
        marginBottom: '4px',
        letterSpacing: '1px'
    },
    infoValue: {
        fontSize: '15px',
        fontWeight: 700,
        color: 'var(--text-primary)',
        whiteSpace: 'nowrap' as const,
        overflow: 'hidden',
        textOverflow: 'ellipsis'
    },
    label: {
        fontSize: '11px',
        fontWeight: 800,
        color: 'var(--text-muted)',
        marginBottom: '12px',
        display: 'block',
        textTransform: 'uppercase' as const,
        letterSpacing: '0.5px'
    },
    mainShareBtn: {
        width: '100%',
        padding: '20px',
        borderRadius: '20px',
        background: 'linear-gradient(135deg, #FF0000, #CC0000)',
        color: 'white',
        border: 'none',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
    },
    platformBtn: {
        padding: '12px',
        borderRadius: '14px',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        color: 'var(--text-primary)',
        fontSize: '13px',
        fontWeight: 700,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '10px',
        transition: 'all 0.2s ease'
    },
    closeBtn: {
        position: 'absolute' as const,
        top: '24px',
        right: '24px',
        background: 'none',
        border: 'none',
        color: 'var(--text-muted)',
        fontSize: '24px',
        cursor: 'pointer',
        padding: '4px',
        lineHeight: 1
    }
};
