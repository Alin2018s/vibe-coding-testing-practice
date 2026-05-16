import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DashboardPage } from '../DashboardPage';
import { useAuth } from '../../context/AuthContext';
import { productApi } from '../../api/productApi';
import { useNavigate, BrowserRouter } from 'react-router-dom';
import React from 'react';

// Mock useAuth
vi.mock('../../context/AuthContext', () => ({
    useAuth: vi.fn()
}));

// Mock productApi
vi.mock('../../api/productApi', () => ({
    productApi: {
        getProducts: vi.fn()
    }
}));

// Mock useNavigate
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: vi.fn(),
    };
});

describe('DashboardPage', () => {
    const mockLogout = vi.fn();
    const mockNavigate = vi.fn();
    const mockUser = { username: 'test_user', role: 'user' };
    const mockProducts = [
        { id: 1, name: '測試商品1', price: 100, description: '描述1' },
        { id: 2, name: '測試商品2', price: 2000, description: '描述2' },
    ];

    beforeEach(() => {
        vi.clearAllMocks();
        (useNavigate as any).mockReturnValue(mockNavigate);
        (useAuth as any).mockReturnValue({
            user: mockUser,
            logout: mockLogout,
        });
        (productApi.getProducts as any).mockResolvedValue(mockProducts);
    });

    const renderWithRouter = (ui: React.ReactElement) => {
        return render(<BrowserRouter>{ui}</BrowserRouter>);
    };

    describe('前端元素', () => {
        it('渲染儀表板基本元素', async () => {
            renderWithRouter(<DashboardPage />);
            
            expect(screen.getByText('儀表板')).toBeInTheDocument();
            expect(screen.getByText(/Welcome, test_user/)).toBeInTheDocument();
            expect(screen.getByText('T')).toBeInTheDocument(); // 首字母頭像
            expect(screen.getByRole('button', { name: '登出' })).toBeInTheDocument();
        });
    });

    describe('驗證權限', () => {
        it('管理員顯示管理後台連結', async () => {
            (useAuth as any).mockReturnValue({
                user: { username: 'admin', role: 'admin' },
                logout: mockLogout,
            });
            
            renderWithRouter(<DashboardPage />);
            expect(screen.getByText('🛠️ 管理後台')).toBeInTheDocument();
        });

        it('一般用戶隱藏管理後台連結', async () => {
            (useAuth as any).mockReturnValue({
                user: { username: 'user', role: 'user' },
                logout: mockLogout,
            });
            
            renderWithRouter(<DashboardPage />);
            expect(screen.queryByText('🛠️ 管理後台')).not.toBeInTheDocument();
        });
    });

    describe('Mock API', () => {
        it('成功載入並顯示商品列表', async () => {
            renderWithRouter(<DashboardPage />);
            
            // 驗證 Loading 狀態
            expect(screen.getByText('載入商品中...')).toBeInTheDocument();

            // 驗證商品渲染
            await waitFor(() => {
                expect(screen.getByText('測試商品1')).toBeInTheDocument();
                expect(screen.getByText('描述1')).toBeInTheDocument();
                expect(screen.getByText('NT$ 100')).toBeInTheDocument();
                
                expect(screen.getByText('測試商品2')).toBeInTheDocument();
                expect(screen.getByText('NT$ 2,000')).toBeInTheDocument();
            });
        });

        it('載入失敗顯示錯誤訊息', async () => {
            const errorMessage = 'API 錯誤';
            (productApi.getProducts as any).mockRejectedValueOnce({
                response: {
                    data: { message: errorMessage }
                }
            });
            
            renderWithRouter(<DashboardPage />);
            
            await waitFor(() => {
                expect(screen.getByText(errorMessage)).toBeInTheDocument();
            });
        });
    });

    describe('function 邏輯', () => {
        it('執行登出操作', async () => {
            renderWithRouter(<DashboardPage />);
            
            const logoutButton = screen.getByRole('button', { name: '登出' });
            fireEvent.click(logoutButton);

            expect(mockLogout).toHaveBeenCalled();
            expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true, state: null });
        });
    });
});
