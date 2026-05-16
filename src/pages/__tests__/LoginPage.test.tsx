import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LoginPage } from '../LoginPage';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import React from 'react';

// Mock useAuth
vi.mock('../../context/AuthContext', () => ({
    useAuth: vi.fn()
}));

// Mock useNavigate
vi.mock('react-router-dom', () => ({
    useNavigate: vi.fn(),
    // 如果 LoginPage 裡有用到 Link 等組件，這裡可能需要 mock 其他部分
}));

describe('LoginPage', () => {
    const mockLogin = vi.fn();
    const mockNavigate = vi.fn();
    const mockClearAuthExpiredMessage = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        (useNavigate as any).mockReturnValue(mockNavigate);
        (useAuth as any).mockReturnValue({
            login: mockLogin,
            isAuthenticated: false,
            authExpiredMessage: '',
            clearAuthExpiredMessage: mockClearAuthExpiredMessage,
        });
    });

    describe('前端元素', () => {
        it('渲染登入頁面基本元素', () => {
            render(<LoginPage />);
            
            expect(screen.getByText('歡迎回來')).toBeInTheDocument();
            expect(screen.getByLabelText('電子郵件')).toBeInTheDocument();
            expect(screen.getByLabelText('密碼')).toBeInTheDocument();
            expect(screen.getByRole('button', { name: '登入' })).toBeInTheDocument();
        });
    });

    describe('function 邏輯', () => {
        it('Email 格式驗證 - 錯誤格式', async () => {
            render(<LoginPage />);
            
            const emailInput = screen.getByLabelText('電子郵件');
            const submitButton = screen.getByRole('button', { name: '登入' });

            fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
            fireEvent.click(submitButton);

            expect(await screen.findByText('請輸入有效的 Email 格式')).toBeInTheDocument();
            expect(mockLogin).not.toHaveBeenCalled();
        });

        it('密碼格式驗證 - 長度不足', async () => {
            render(<LoginPage />);
            
            const emailInput = screen.getByLabelText('電子郵件');
            const passwordInput = screen.getByLabelText('密碼');
            const submitButton = screen.getByRole('button', { name: '登入' });

            fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
            fireEvent.change(passwordInput, { target: { value: 'abc1' } });
            fireEvent.click(submitButton);

            expect(await screen.findByText('密碼必須至少 8 個字元')).toBeInTheDocument();
            expect(mockLogin).not.toHaveBeenCalled();
        });

        it('密碼格式驗證 - 缺少數字或字母', async () => {
            const { rerender } = render(<LoginPage />);
            
            const emailInput = screen.getByLabelText('電子郵件');
            const passwordInput = screen.getByLabelText('密碼');
            const submitButton = screen.getByRole('button', { name: '登入' });

            fireEvent.change(emailInput, { target: { value: 'test@example.com' } });

            // Only letters
            fireEvent.change(passwordInput, { target: { value: 'passwordonly' } });
            fireEvent.click(submitButton);
            expect(await screen.findByText('密碼必須包含英文字母和數字')).toBeInTheDocument();

            // Only numbers
            fireEvent.change(passwordInput, { target: { value: '12345678' } });
            fireEvent.click(submitButton);
            expect(await screen.findByText('密碼必須包含英文字母和數字')).toBeInTheDocument();
            
            expect(mockLogin).not.toHaveBeenCalled();
        });
    });

    describe('Mock API', () => {
        it('登入成功跳轉', async () => {
            mockLogin.mockResolvedValueOnce(undefined);
            render(<LoginPage />);
            
            const emailInput = screen.getByLabelText('電子郵件');
            const passwordInput = screen.getByLabelText('密碼');
            const submitButton = screen.getByRole('button', { name: '登入' });

            fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
            fireEvent.change(passwordInput, { target: { value: 'password123' } });
            fireEvent.click(submitButton);

            expect(screen.getByText('登入中...')).toBeInTheDocument();
            expect(submitButton).toBeDisabled();

            await waitFor(() => {
                expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
                expect(mockNavigate).toHaveBeenCalledWith('/dashboard', { replace: true });
            });
        });

        it('登入失敗顯示錯誤訊息', async () => {
            const errorMessage = '帳號或密碼錯誤';
            mockLogin.mockRejectedValueOnce({
                response: {
                    data: { message: errorMessage }
                }
            });
            
            render(<LoginPage />);
            
            const emailInput = screen.getByLabelText('電子郵件');
            const passwordInput = screen.getByLabelText('密碼');
            const submitButton = screen.getByRole('button', { name: '登入' });

            fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
            fireEvent.change(passwordInput, { target: { value: 'password123' } });
            fireEvent.click(submitButton);

            expect(await screen.findByText(errorMessage)).toBeInTheDocument();
        });
    });

    describe('驗證權限', () => {
        it('處理已存在過期訊息', () => {
            const expiredMessage = '您的連線已過期，請重新登入';
            (useAuth as any).mockReturnValue({
                login: mockLogin,
                isAuthenticated: false,
                authExpiredMessage: expiredMessage,
                clearAuthExpiredMessage: mockClearAuthExpiredMessage,
            });

            render(<LoginPage />);

            expect(screen.getByText(expiredMessage)).toBeInTheDocument();
            expect(mockClearAuthExpiredMessage).toHaveBeenCalled();
        });
    });
});
