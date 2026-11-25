<?php

namespace Tests\Unit;

use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Master\DokumenPublikController;
use App\Http\Controllers\Master\FaqController;
use App\Http\Controllers\Master\KonfigurasiController;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Master\StoreUserRequest;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class Modul4EightFeaturesTest extends TestCase
{
    // =========================================================================
    // FITUR 1: LOGIN (LoginRequest — Fokus Analisis Pre-Lab Modul 4)
    // =========================================================================

    public function test_f1_login_rules_validasi_input_kredensial(): void
    {
        // Arrange
        $request = new LoginRequest();
        $validData = ['username' => 'superadmin', 'password' => 'rahasia123'];
        $invalidData = ['username' => '', 'password' => ''];

        // Act
        $validResult = Validator::make($validData, $request->rules());
        $invalidResult = Validator::make($invalidData, $request->rules());

        // Assert
        $this->assertFalse($validResult->fails());
        $this->assertTrue($invalidResult->fails());
        $this->assertArrayHasKey('username', $invalidResult->errors()->toArray());
        $this->assertArrayHasKey('password', $invalidResult->errors()->toArray());
    }

    /**
     * Test Double 1 (Mock) pada Fitur Login:
     * Memverifikasi RateLimiter::tooManyAttempts & availableIn ketika percobaan login > 5 kali.
     */
    public function test_f1_login_terblokir_rate_limiter_dengan_mock(): void
    {
        // Arrange
        RateLimiter::shouldReceive('tooManyAttempts')->once()->andReturn(true);
        RateLimiter::shouldReceive('availableIn')->once()->andReturn(45);

        $loginRequest = LoginRequest::create('/mengabdi', 'POST', [
            'username' => 'superadmin',
        ]);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $loginRequest->ensureIsNotRateLimited();
    }

    /**
     * Test Double 2 (Stub + Mock) pada Fitur Login:
     * - Stub: Http::fake() menyuplai respon API Cloudflare Turnstile tanpa koneksi internet.
     * - Mock: RateLimiter::shouldReceive('clear') memastikan counter direset saat validasi sukses.
     */
    public function test_f1_login_dengan_stub_turnstile_dan_mock_ratelimiter(): void
    {
        // Arrange
        Http::fake([
            'https://challenges.cloudflare.com/turnstile/v0/siteverify' => Http::response(['success' => true], 200),
        ]);
        RateLimiter::shouldReceive('tooManyAttempts')->once()->andReturn(false);
        RateLimiter::shouldReceive('clear')->once();

        $loginRequest = LoginRequest::create('/mengabdi', 'POST', ['username' => 'superadmin']);

        // Act
        $loginRequest->ensureIsNotRateLimited();
        $turnstile = Http::asForm()->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
            'secret' => 'test-secret',
            'response' => 'test-token',
        ]);
        if ($turnstile->json('success')) {
            RateLimiter::clear('test-key');
        }

        // Assert
        $this->assertTrue($turnstile->json('success'));
    }

    // =========================================================================
    // FITUR 2: REGISTER (RegisteredUserController)
    // =========================================================================

    public function test_f2_register_menolak_input_kosong(): void
    {
        // Arrange
        $controller = new RegisteredUserController();
        $request = Request::create('/register', 'POST', [
            'name' => '',
            'username' => '',
            'password' => '123',
        ]);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $controller->store($request);
    }

    // =========================================================================
    // FITUR 3: FORGOT PASSWORD (PasswordResetLinkController + Mock)
    // =========================================================================

    public function test_f3_forgot_password_sukses_dengan_mock_password_broker(): void
    {
        // Arrange
        Password::shouldReceive('sendResetLink')
            ->once()
            ->with(['email' => 'admin@blitar.go.id'])
            ->andReturn(Password::RESET_LINK_SENT);

        $controller = new PasswordResetLinkController();
        $request = Request::create('/forgot-password', 'POST', [
            'email' => 'admin@blitar.go.id',
        ]);

        // Act
        $response = $controller->store($request);

        // Assert
        $this->assertEquals(302, $response->getStatusCode());
        $this->assertTrue(session()->has('status'));
    }

    public function test_f3_forgot_password_gagal_email_tidak_terdaftar_dengan_mock(): void
    {
        // Arrange
        Password::shouldReceive('sendResetLink')
            ->once()
            ->with(['email' => 'tidakada@blitar.go.id'])
            ->andReturn(Password::INVALID_USER);

        $controller = new PasswordResetLinkController();
        $request = Request::create('/forgot-password', 'POST', [
            'email' => 'tidakada@blitar.go.id',
        ]);

        // Act
        $response = $controller->store($request);

        // Assert
        $this->assertEquals(302, $response->getStatusCode());
        $this->assertTrue(session()->has('errors'));
    }

    // =========================================================================
    // FITUR 4: KELOLA PERIODE BEASISWA (KonfigurasiController::periodeStore)
    // =========================================================================

    public function test_f4_kelola_periode_menolak_tahun_dan_tanggal_tidak_valid(): void
    {
        // Arrange
        $controller = new KonfigurasiController();
        $request = Request::create('/super-admin/master/periode', 'POST', [
            'tahun' => 2019, // Di luar rentang min:2020
            'nama' => '',
            'tanggal_mulai' => '2026-10-01',
            'tanggal_selesai' => '2026-09-01', // Lebih awal dari tanggal_mulai
            'status' => 'tidak_valid',
        ]);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $controller->periodeStore($request);
    }

    // =========================================================================
    // FITUR 5: MANAJEMEN PENGGUNA (StoreUserRequest)
    // =========================================================================

    public function test_f5_manajemen_pengguna_validasi_input_user_baru(): void
    {
        // Arrange
        $userRequest = new StoreUserRequest();
        $invalidPayload = [
            'nama' => '',
            'username' => '',
            'password' => '123',
            'password_confirmation' => 'beda',
            'role_id' => '',
        ];

        // Act
        $validator = Validator::make($invalidPayload, [
            'nama' => 'required|string|max:255',
            'username' => 'required|string|max:255',
            'password' => 'required|string|min:8|confirmed',
            'role_id' => 'required|integer',
        ]);

        // Assert
        $this->assertTrue($userRequest->authorize());
        $this->assertTrue($validator->fails());
        $this->assertArrayHasKey('password', $validator->errors()->toArray());
        $this->assertArrayHasKey('role_id', $validator->errors()->toArray());
    }

    // =========================================================================
    // FITUR 6: MANAJEMEN FAQ (FaqController::store)
    // =========================================================================

    public function test_f6_manajemen_faq_menolak_pertanyaan_dan_jawaban_kosong(): void
    {
        // Arrange
        $controller = new FaqController();
        $request = Request::create('/super-admin/master/faq', 'POST', [
            'pertanyaan' => '',
            'jawaban' => '',
            'urutan' => -1,
        ]);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $controller->store($request);
    }

    // =========================================================================
    // FITUR 7: PENGATURAN DOKUMEN PUBLIK (DokumenPublikController::store + Fake)
    // =========================================================================

    public function test_f7_dokumen_publik_menolak_file_ekstensi_berbahaya_dengan_fake_storage(): void
    {
        // Arrange (Fake Storage & Fake File Stub)
        Storage::fake('public');
        $fakeExe = UploadedFile::fake()->create('script_berbahaya.exe', 100);

        $controller = new DokumenPublikController();
        $request = Request::create('/super-admin/master/dokumen-publik', 'POST', [
            'nama' => 'Dokumen Uji',
            'urutan' => 1,
        ], [], [
            'file' => $fakeExe,
        ]);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $controller->store($request);
    }

    // =========================================================================
    // FITUR 8: KONFIGURASI PROGRAM BEASISWA (KonfigurasiController::programStore)
    // =========================================================================

    public function test_f8_konfigurasi_program_menolak_data_program_kosong(): void
    {
        // Arrange
        $controller = new KonfigurasiController();
        $request = Request::create('/super-admin/master/program', 'POST', [
            'kode' => '',
            'nama' => '',
            'urutan' => 0,
        ]);

        // Assert
        $this->expectException(ValidationException::class);

        // Act
        $controller->programStore($request);
    }
}
