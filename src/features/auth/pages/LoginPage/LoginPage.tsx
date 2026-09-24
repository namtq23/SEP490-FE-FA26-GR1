import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/authContext';
import type { UserSession } from '@/types/common';
import { LoginForm, DemoAccountPicker } from '../../components';
import styles from './LoginPage.module.css';

const ROLE_LANDING_ROUTES: Record<string, string> = {
  staff: '/',
  manager: '/approval',
  department_head: '/department/dashboard',
  seller: '/seller/dashboard',
  admin: '/admin/users',
};

export function LoginPage() {
  const [prefillEmail, setPrefillEmail] = useState('');
  const [prefillPassword, setPrefillPassword] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const handleLoginSuccess = (loggedInUser?: UserSession) => {
    // Nếu có redirect route từ trước đó (bị chặn bởi AuthGuard)
    const state = location.state as { from?: { pathname: string } } | undefined;
    const fromPath = state?.from?.pathname;

    if (fromPath && fromPath !== '/login') {
      navigate(fromPath, { replace: true });
    } else {
      const currentRole = loggedInUser?.role ?? user.role;
      const defaultRoute = ROLE_LANDING_ROUTES[currentRole] ?? '/';
      navigate(defaultRoute, { replace: true });
    }
  };

  const handlePrefill = (email: string, pass: string) => {
    setPrefillEmail(email);
    setPrefillPassword(pass);
  };

  return (
    <div className={styles.page}>
      {/* Cột trái: Giới thiệu thương hiệu & Điểm nhấn tính năng */}
      <div className={styles.bannerSide}>
        <div className={styles.bannerTop}>
          <div className={styles.logoIcon}>✈</div>
          <div>
            <h1 className={styles.brandName}>BBK Travel</h1>
            <span className={styles.brandDesc}>Hệ thống Báo giá Tour Du lịch</span>
          </div>
        </div>

        <div className={styles.bannerContent}>
          <div className={styles.bannerTag}>
            <span>🚀</span>
            <span>Nền tảng Báo giá & Quản lý Tour Chuyên nghiệp</span>
          </div>

          <h2 className={styles.bannerTitle}>
            Số hoá quy trình định giá tour đa chiều
          </h2>

          <p className={styles.bannerSubtitle}>
            Tự động hoá tính toán chi phí lưu trú, nhà hàng, vận chuyển và visa; đối soát hợp đồng PDF
            và phê duyệt giá nhanh chóng theo phân cấp quyền hạn.
          </p>

          <div className={styles.featuresList}>
            <div className={styles.featureItem}>
              <span className={styles.featureIcon}>🏨</span>
              <div className={styles.featureText}>
                <span className={styles.featureTitle}>Bảng giá đa chiều (5 chiều tiêu chí)</span>
                <span className={styles.featureDesc}>
                  Quản lý hạng sao, hạng phòng, mùa cao/thấp điểm, phân khúc quốc tịch và giá offer riêng.
                </span>
              </div>
            </div>

            <div className={styles.featureItem}>
              <span className={styles.featureIcon}>📑</span>
              <div className={styles.featureText}>
                <span className={styles.featureTitle}>Đối soát song song tài liệu gốc</span>
                <span className={styles.featureDesc}>
                  Giao diện duyệt giá đối chiếu trực tiếp dữ liệu số với bản scan PDF hợp đồng nhà cung cấp.
                </span>
              </div>
            </div>

            <div className={styles.featureItem}>
              <span className={styles.featureIcon}>⚖️</span>
              <div className={styles.featureText}>
                <span className={styles.featureTitle}>Kiểm soát quy tắc & Ngoại lệ giá</span>
                <span className={styles.featureDesc}>
                  Duyệt quy tắc dùng chung giữa các bộ phận, bảo đảm tính nhất quán chính sách biên lợi nhuận.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.bannerFooter}>
          <span>Đồ án Tốt nghiệp SEP490 — Kỳ FA26</span>
          <span>Phiên bản v1.0.0</span>
        </div>
      </div>

      {/* Cột phải: Form đăng nhập & Chọn tài khoản demo */}
      <div className={styles.formSide}>
        <div className={styles.formContainer}>
          <div className={styles.formHeaderMobile}>
            <div className={styles.logoIcon} style={{ width: 36, height: 36, fontSize: 18 }}>✈</div>
            <div>
              <h2 className={styles.brandName} style={{ color: 'var(--color-primary)', fontSize: 20 }}>BBK Travel</h2>
            </div>
          </div>

          <LoginForm
            onSuccess={handleLoginSuccess}
            prefillEmail={prefillEmail}
            prefillPassword={prefillPassword}
          />

          <DemoAccountPicker
            onPrefill={handlePrefill}
            onLoginSuccess={handleLoginSuccess}
          />
        </div>
      </div>
    </div>
  );
}
