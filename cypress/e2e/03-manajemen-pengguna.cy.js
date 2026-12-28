describe("Fitur 3: Manajemen Pengguna (Super Admin)", () => {
  beforeEach(() => {
    // Prasyarat: Login sebagai Super Admin agar dapat mengakses Kelola Pengguna
    cy.loginSuperAdmin();
    cy.visit("/super-admin/master/users");
  });

  it("TC-AUTO-USR-01 (Positif): Mencari pengguna dan memfilter berdasarkan status Aktif dan urutan Terbaru", () => {
    // Pastikan halaman Kelola Pengguna tampil
    cy.contains("Kelola Pengguna").should("be.visible");

    // Cari username 'superadmin' terlebih dahulu (karena daftar pengguna dipaginasi 15 baris per halaman)
    cy.get('input[name="search"]').clear().type("superadmin{enter}");
    cy.url().should("include", "search=superadmin");

    // Filter status Aktif sambil mempertahankan parameter pencarian
    cy.get('select[name="status"]').select("aktif");
    cy.url().should("include", "status=aktif");

    // Urutkan Terbaru Dibuat
    cy.get('select[name="urutan_waktu"]').select("terbaru");
    cy.url().should("include", "urutan_waktu=terbaru");

    // Assertion: akun superadmin tampil di dalam daftar pengguna hasil filter
    cy.contains("code", "superadmin").should("be.visible");
  });

  it("TC-AUTO-USR-02 (Negatif): Menolak pembuatan akun baru jika username sudah terdaftar (duplikat)", () => {
    // Buka modal Tambah User
    cy.contains("button", "Tambah User").click();
    cy.get("#modal-tambah-user").should("not.have.class", "hidden");

    // Isi form dengan username yang sudah dipakai ('superadmin')
    cy.get('#modal-tambah-user input[name="nama"]').clear().type("User Duplikat Uji");
    cy.get('#modal-tambah-user input[name="username"]').clear().type("superadmin");
    cy.get('#modal-tambah-user input[name="password"]').clear().type("12345678");
    cy.get('#modal-tambah-user select[name="role_id"]').select(1);

    // Submit form
    cy.get('#modal-tambah-user button[type="submit"]').click();

    // Assertion: validasi gagal tampil dan user duplikat tidak tersimpan
    cy.get(".swal2-popup").should("be.visible").and("contain.text", "Validasi Gagal");
    cy.get(".swal2-confirm").click();
    cy.url().should("include", "/super-admin/master/users");
    cy.contains("User Duplikat Uji").should("not.exist");
  });
});
