import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import {
  AppBadge,
  AppButton,
  AppInput,
  EmptyState,
} from '@/presentation/design-system';

describe('MakasStudio Design System Components', () => {
  it('AppButton calls onPress when enabled and blocks when disabled or loading', async () => {
    const onPress = jest.fn();
    const { getByText, rerender, getByTestId } = await render(
      <AppButton title="Randevu Al" onPress={onPress} />,
    );

    await fireEvent.press(getByText('Randevu Al'));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(<AppButton title="Randevu Al" onPress={onPress} disabled />);
    await fireEvent.press(getByText('Randevu Al'));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(<AppButton title="Randevu Al" onPress={onPress} loading testID="btn" />);
    expect(getByTestId('app-button-loader')).toBeTruthy();
  });

  it('AppInput renders label, error message and toggles password visibility', async () => {
    const { getByText, getByLabelText, getByPlaceholderText } = await render(
      <AppInput
        label="Şifre"
        placeholder="Şifrenizi girin"
        isPassword
        error="Şifre zorunludur"
      />,
    );

    expect(getByText('Şifre')).toBeTruthy();
    expect(getByText('Şifre zorunludur')).toBeTruthy();

    const input = getByPlaceholderText('Şifrenizi girin');
    expect(input.props.secureTextEntry).toBe(true);

    await fireEvent.press(getByLabelText('Şifreyi göster'));
    expect(getByPlaceholderText('Şifrenizi girin').props.secureTextEntry).toBe(false);
  });

  it('AppBadge and EmptyState render content and trigger action', async () => {
    const onAction = jest.fn();
    const { getByText } = await render(
      <>
        <AppBadge label="Onaylandı" variant="success" />
        <EmptyState
          title="Henüz randevun yok"
          description="Yakınındaki salonları keşfedebilirsin."
          actionLabel="Keşfet"
          onAction={onAction}
        />
      </>,
    );

    expect(getByText('Onaylandı')).toBeTruthy();
    expect(getByText('Henüz randevun yok')).toBeTruthy();

    await fireEvent.press(getByText('Keşfet'));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
