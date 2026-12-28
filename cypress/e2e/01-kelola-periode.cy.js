describe("Fitur 1: Kelola Periode Beasiswa (Super Admin)", () => {
  beforeEach(() => {
    // Prasyarat: Login sebagai Super Admin agar dapat mengakses Master Periode
    cy.loginSuperAdmin();
    cy.visit("/super-admin/master/periode");
  });

  it("TC-AUTO-PER-01 (Positif): Mencari periode 2026, memperbarui nama periode, lalu mengembalikannya ke semula", () => {
    const namaSementara = "Periode Uji Otomatis Cypress 2026";

    // Pastikan halaman Kelola Periode dan data tahun 2026 tampil
    cy.contains("Periode Beasiswa").should("be.visible");
    cy.contains("tr", "2026").should("be.visible");

    // Uji pencarian periode tahun 2026 melalui kotak Cari data
    cy.get('input[name="search"]').clear().type("2026{enter}");
    cy.url().should("include", "search=2026");

    // Ambil nama asli periode 2026 sebelum diubah agar bisa dikembalikan seperti semula
    cy.contains("tr", "2026")
      .find("td")
      .eq(1)
      .invoke("text")
      .then((namaAsliRaw) => {
        const namaAsli = namaAsliRaw.trim();

        // Buka modal Edit Periode
        cy.contains("tr", "2026").find('button[title="Edit"]').click();
        cy.get("#modal-edit-periode").should("not.have.class", "hidden");

        // Ubah nama periode lalu klik Update
        cy.get("#edit_nama").clear().type(namaSementara);
        cy.get('#form-edit-periode button[type="submit"]').click();

        // Assertion 1: Popup SweetAlert2 'Periode berhasil diperbarui.' tampil
        cy.get(".swal2-popup").should("be.visible").and("contain.text", "Periode berhasil diperbarui.");
        cy.get(".swal2-confirm").click();
        cy.get(".swal2-container").should("not.exist");

        // Assertion 2: Nama periode baru tampil di tabel
        cy.contains("td", namaSementara).should("be.visible");

        // Cleanup: Kembalikan nama periode 2026 ke nama aslinya agar state bersih
        cy.contains("tr", "2026").find('button[title="Edit"]').click();
        cy.get("#modal-edit-periode").should("not.have.class", "hidden");
        cy.get("#edit_nama").clear().type(namaAsli);
        cy.get('#form-edit-periode button[type="submit"]').click();
        cy.get(".swal2-popup").should("be.visible").and("contain.text", "Periode berhasil diperbarui.");
        cy.get(".swal2-confirm").click();
        cy.get(".swal2-container").should("not.exist");
        cy.contains("td", namaAsli).should("be.visible");
      });
  });

  it("TC-AUTO-PER-02 (Negatif): Menolak penyimpanan periode jika tanggal selesai lebih awal dari tanggal mulai", () => {
    // Buka modal Tambah Periode
    cy.contains("button", "Tambah Periode").click();
    cy.get("#modal-tambah-periode").should("not.have.class", "hidden");

    // Isi tanggal selesai lebih awal dari tanggal mulai (invalid)
    cy.get('#modal-tambah-periode input[name="tahun"]').clear().type("2029");
    cy.get('#modal-tambah-periode input[name="nama"]').clear().type("Periode Tanggal Invalid");
    cy.get('#modal-tambah-periode input[name="tanggal_mulai"]').type("2029-10-15");
    cy.get('#modal-tambah-periode input[name="tanggal_selesai"]').type("2029-09-01");
    cy.get('#modal-tambah-periode select[name="status"]').select("draft");

    // Submit form
    cy.get('#modal-tambah-periode button[type="submit"]').click();

    // Assertion: validasi gagal tampil di SweetAlert2 dan data invalid tidak tersimpan di tabel
    cy.get(".swal2-popup").should("be.visible").and("contain.text", "Validasi Gagal");
    cy.get(".swal2-confirm").click();
    cy.url().should("include", "/super-admin/master/periode");
    cy.contains("td", "Periode Tanggal Invalid").should("not.exist");
  });
});
