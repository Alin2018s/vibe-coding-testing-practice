import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AdminPage } from '../AdminPage';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, BrowserRouter } from 'react-router-dom';
import React from 'react';

// Mock useAuth
vi.mock('../../context/AuthContext', () => ({
    useAuth: vi.fn()
}));

// Mock useNavigate
vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: vi.fn(),
    };
});

describe('AdminPage', () => {
    const mockLogout = vi.fn();
    const mockNavigate = vi.fn();
    const mockUser = { username: 'admin_user', role: 'admin' };

    beforeEach(() => {
        vi.clearAllMocks();
        (useNavigate as any).mockReturnValue(mockNavigate);
        (useAuth as any).mockReturnValue({
            user: mockUser,
            logout: mockLogout,
        });
    });

    const renderWithRouter = (ui: React.ReactElement) => {
        return render(<BrowserRouter>{ui}</BrowserRouter>);
    };

    describe('前端元素', () => {
        it('渲染管理後台基本元素', () => {
            renderWithRouter(<AdminPage />);
            
            expect(screen.getByText('🛠️ 管理後台')).toBeInTheDocument();
            expect(screen.getByText('← 返回')).toBeInTheDocument();
            expect(screen.getByText('管理員')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: '登出' })).toBeInTheDocument();
        });
    });

    describe('function 邏輯', () => {
        it('執行登出操作', () => {
            renderWithRouter(<AdminPage />);
            
            const logoutButton = screen.getByRole('button', { name: '登出' });
            fireEvent.click(logoutButton);

            expect(mockLogout).toHaveBeenCalled();
            expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true, state: null });
        });
    });

    describe('驗證權限', () => {
        it('顯示正確的角色標記 - 管理員', () => {
            (useAuth as any).mockReturnValue({
                user: { username: 'admin', role: 'admin' },
                logout: mockLogout,
            });
            
            renderWithRouter(<AdminPage />);
            expect(screen.getByText('管理員')).toBeInTheDocument();
        });

        it('顯示正確的角色標記 - 一般用戶', () => {
            (useAuth as any).mockReturnValue({
                user: { username: 'user', role: 'user' },
                logout: mockLogout,
            });
            
            renderWithRouter(<AdminPage />);
            expect(screen.getByText('一般用戶')).toBeInTheDocument();
        });
    });
});
