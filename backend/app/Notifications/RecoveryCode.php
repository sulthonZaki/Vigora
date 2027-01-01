<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class RecoveryCode extends Notification
{
    public function __construct(public string $token) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)->subject('Pulihkan akun Vigora')
            ->greeting('Atur ulang kata sandi')
            ->line('Salin kode berikut ke aplikasi Vigora. Kode berlaku selama 60 menit.')
            ->line($this->token)
            ->line('Jangan bagikan kode ini. Abaikan email ini jika kamu tidak meminta pemulihan.');
    }
}
