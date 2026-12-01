'use client';

import { useState } from 'react';

export default function RiskGamePage() {
  const INITIAL_MONEY = 36;

  const [money, setMoney] = useState(INITIAL_MONEY);
  const [actionCount, setActionCount] = useState(0);
  const [survivalProb, setSurvivalProb] = useState(1); // Tỷ lệ sống sót tích lũy (0 -> 1)
  const [status, setStatus] = useState('playing'); // 'playing' | 'stopped' | 'busted'
  const [history, setHistory] = useState([]);

  // Hàm RNG độc lập theo tỷ lệ thành công truyền vào (ví dụ 0.67 hoặc 0.99)
  const rollProbability = (successRate) => {
    if (typeof window !== 'undefined' && window.crypto) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      const randomValue = array[0] / (0xffffffff + 1);
      return randomValue < successRate;
    }
    return Math.random() < successRate;
  };

  // Định dạng tiền tệ: số nhỏ giữ nguyên, số lớn chuyển sang dạng a x 10^n
  const formatMoney = (amount) => {
    if (amount === 0) return '0 đ';
    if (!Number.isFinite(amount)) return 'Vô cực đ';

    if (Math.abs(amount) >= 1e6) {
      const exponent = Math.floor(Math.log10(Math.abs(amount)));
      const mantissa = amount / Math.pow(10, exponent);
      const formattedMantissa = mantissa.toFixed(2).replace('.', ',');
      return `${formattedMantissa} × 10^${exponent} đ`;
    }

    return amount.toLocaleString('vi-VN') + ' đ';
  };

  // Xử lý lượt cược chung cho Gấp đôi (x2, 67%) và x1.01 (99%)
  const handleBet = ({ label, multiplier, successRate }) => {
    if (status !== 'playing') return;

    const nextStep = actionCount + 1;
    const nextSurvival = survivalProb * successRate;
    const isSuccess = rollProbability(successRate);
    const failPercent = Math.round((1 - successRate) * 100);
    const successPercent = Math.round(successRate * 100);

    setActionCount(nextStep);
    setSurvivalProb(nextSurvival);

    if (isSuccess) {
      const newMoney = money * multiplier;
      setMoney(newMoney);
      setHistory((prev) => [
        {
          step: nextStep,
          action: label,
          successPercent,
          failPercent,
          result: 'success',
          amount: newMoney,
        },
        ...prev,
      ]);
    } else {
      setMoney(0);
      setStatus('busted');
      setHistory((prev) => [
        {
          step: nextStep,
          action: label,
          successPercent,
          failPercent,
          result: 'busted',
          amount: 0,
        },
        ...prev,
      ]);
    }
  };

  // Xử lý bấm Dừng lại (Chốt lời)
  const handleStop = () => {
    if (status !== 'playing') return;
    setStatus('stopped');
  };

  // Chơi lại từ đầu
  const handleReset = () => {
    setMoney(INITIAL_MONEY);
    setActionCount(0);
    setSurvivalProb(1);
    setStatus('playing');
    setHistory([]);
  };

  const cumulativeSurvivalPercent = (survivalProb * 100).toFixed(2);

  return (
    <div
      style={{
        padding: '40px 20px',
        fontFamily: 'Arial, sans-serif',
        maxWidth: '900px',
        margin: '0 auto',
        textAlign: 'center',
      }}
    >
      <h1 style={{ fontSize: '32px', color: '#0070f3', marginBottom: '8px' }}>
        Bắt đầu cá cược, chúc ông chủ may mắn nhé
      </h1>
      <p style={{ fontSize: '16px', color: '#666', marginBottom: '30px' }}>
        Chọn <strong>Gấp đôi (67% thắng)</strong>, <strong>x1.01 (99% thắng)</strong> hoặc{' '}
        <strong>Dừng lại</strong>. Bạn sợ à?
      </p>

      {/* Khu vực hiển thị Số tiền trên cùng */}
      <div
        style={{
          padding: '35px 20px',
          borderRadius: '16px',
          backgroundColor:
            status === 'busted'
              ? '#fef2f2'
              : status === 'stopped'
              ? '#f0fdf4'
              : '#f8fafc',
          border: `3px solid ${
            status === 'busted'
              ? '#ef4444'
              : status === 'stopped'
              ? '#22c55e'
              : '#cbd5e1'
          }`,
          marginBottom: '25px',
          transition: 'all 0.3s ease',
        }}
      >
        <div
          style={{
            fontSize: '15px',
            color: '#64748b',
            marginBottom: '8px',
            fontWeight: 'bold',
          }}
        >
          SỐ TIỀN HIỆN TẠI
        </div>
        <div
          style={{
            fontSize: '48px',
            fontWeight: 'bold',
            color:
              status === 'busted'
                ? '#dc2626'
                : status === 'stopped'
                ? '#16a34a'
                : '#0f172a',
            wordBreak: 'break-word',
            overflowWrap: 'anywhere',
          }}
        >
          {formatMoney(money)}
        </div>

        {/* Bộ đếm số lần bấm & Xác suất sống sót tích lũy */}
        <div
          style={{
            marginTop: '18px',
            display: 'flex',
            justifyContent: 'center',
            gap: '20px',
            flexWrap: 'wrap',
            fontSize: '15px',
            color: '#475569',
          }}
        >
          <span
            style={{
              padding: '6px 14px',
              backgroundColor: '#e2e8f0',
              borderRadius: '20px',
              fontWeight: 'bold',
            }}
          >
            Số lần đã bấm: {actionCount}
          </span>
          <span
            style={{
              padding: '6px 14px',
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              borderRadius: '20px',
              fontWeight: 'bold',
            }}
          >
            Tỷ lệ sống sót tích lũy: {cumulativeSurvivalPercent}%
          </span>
        </div>
      </div>

      {/* Thông báo kết quả khi Dừng hoặc Nổ */}
      {status === 'busted' && (
        <div
          style={{
            padding: '16px',
            backgroundColor: '#fee2e2',
            color: '#991b1b',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '18px',
            fontWeight: 'bold',
          }}
        >
          BÙM! Bạn đã dính ô đen đủi ở lần bấm thứ {actionCount} và bay màu toàn bộ!
        </div>
      )}

      {status === 'stopped' && (
        <div
          style={{
            padding: '16px',
            backgroundColor: '#dcfce7',
            color: '#166534',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '18px',
            fontWeight: 'bold',
          }}
        >
          Bạn sợ rồi và mang về {formatMoney(money)}.
        </div>
      )}

      {/* 3 Ô LỰA CHỌN: Gấp đôi (67%) | x1.01 (99%) | Dừng lại */}
      {status === 'playing' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '16px',
            marginBottom: '30px',
          }}
        >
          {/* Ô 1: Gấp đôi (67% thành công) */}
          <button
            onClick={() =>
              handleBet({
                label: 'Gấp đôi (x2)',
                multiplier: 2,
                successRate: 0.67,
              })
            }
            style={{
              padding: '22px 16px',
              backgroundColor: '#0070f3',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 112, 243, 0.3)',
              transition: 'transform 0.1s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              GẤP ĐÔI (67%)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.92 }}>
              67% lên {formatMoney(money * 2)} • 33% về 0đ
            </div>
          </button>

          {/* Ô 2: x1.01 (99% thành công) */}
          <button
            onClick={() =>
              handleBet({
                label: 'Nhân 1.01 (x1.01)',
                multiplier: 1.01,
                successRate: 0.99,
              })
            }
            style={{
              padding: '22px 16px',
              backgroundColor: '#f59e0b',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
              transition: 'transform 0.1s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              x1.01 (99%)
            </div>
            <div style={{ fontSize: '13px', opacity: 0.95 }}>
              99% lên {formatMoney(money * 1.01)} • 1% về 0đ
            </div>
          </button>

          {/* Ô 3: Dừng lại */}
          <button
            onClick={handleStop}
            style={{
              padding: '22px 16px',
              backgroundColor: '#22c55e',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(34, 197, 94, 0.3)',
              transition: 'transform 0.1s ease',
            }}
            onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.97)')}
            onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <div style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '6px' }}>
              DỪNG LẠI
            </div>
            <div style={{ fontSize: '13px', opacity: 0.92 }}>
              An toàn mang về {formatMoney(money)}
            </div>
          </button>
        </div>
      ) : (
        <div style={{ marginBottom: '30px' }}>
          <button
            onClick={handleReset}
            style={{
              padding: '16px 40px',
              backgroundColor: '#0f172a',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
          >
            Chơi lại từ {INITIAL_MONEY} đ
          </button>
        </div>
      )}

      {/* Lịch sử các lần bấm */}
      {history.length > 0 && (
        <div style={{ textAlign: 'left', marginTop: '20px' }}>
          <h3
            style={{
              fontSize: '16px',
              color: '#334155',
              borderBottom: '2px solid #e2e8f0',
              paddingBottom: '8px',
              marginBottom: '12px',
            }}
          >
            Lịch sử các lần bấm ({history.length})
          </h3>
          <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
            {history.map((item) => (
              <div
                key={item.step}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  marginBottom: '8px',
                  borderRadius: '8px',
                  backgroundColor: item.result === 'success' ? '#f8fafc' : '#fef2f2',
                  border: `1px solid ${item.result === 'success' ? '#e2e8f0' : '#fecaca'}`,
                  fontSize: '14px',
                }}
              >
                <span>
                  <strong>Lần #{item.step} [{item.action}]:</strong>{' '}
                  {item.result === 'success' ? (
                    <span style={{ color: '#16a34a', fontWeight: 'bold' }}>
                      Thành công ({item.successPercent}%)
                    </span>
                  ) : (
                    <span style={{ color: '#dc2626', fontWeight: 'bold' }}>
                      Dính {item.failPercent}% — Mất trắng!
                    </span>
                  )}
                </span>
                <span
                  style={{
                    fontWeight: 'bold',
                    color: '#0f172a',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  {formatMoney(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
