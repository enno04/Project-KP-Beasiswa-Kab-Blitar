describe("Fitur 2: Manajemen FAQ / Master FAQ (Super Admin)", () => {
  beforeEach(() => {
    // Otomatis menyetujui dialog window.confirm() bawaan browser saat hapus data
    cy.on("window:confirm", () => true);

    // Prasyarat: Login sebagai Super Admin agar dapat mengakses Master FAQ
    cy.loginSuperAdmin();
    cy.visit("/super-admin/master/faq");
  });

  it("TC-AUTO-FAQ-01 (Positif): Menambah FAQ baru, mencari FAQ di tabel, lalu menghapusnya kembali", () => {
    const pertanyaanUji = "Bagaimana cara cek status pendaftaran beasiswa Cypress?";
    const jawabanUji = "Pendaftar dapat mengecek status melalui halaman Cek Status menggunakan NIK.";

    // Bersihkan jika masih ada sisa data uji dari eksekusi gagal sebelumnya
    const cleanupExisting = () => {
      cy.get("body").then(($body) => {
        if ($body.find(`tr:contains("${pertanyaanUji}")`).length > 0) {
          cy.contains("tr", pertanyaanUji).first().find('button[title="Hapus"]').click();
          cy.get(".swal2-confirm").click();
          cy.get(".swal2-container").should("not.exist");
          cleanupExisting();
        }
      });
    };
    cleanupExisting();

    // Pastikan halaman Master FAQ tampil
    cy.contains("FAQ (Tanya Jawab)").should("be.visible");

    // Buka modal Tambah FAQ
    cy.contains("button", "Tambah FAQ").click();
    cy.get("#faqModal").should("not.have.class", "hidden");

    // Isi form Tambah FAQ
    cy.get("#pertanyaan").clear().type(pertanyaanUji);
    cy.get("#jawaban").clear().type(jawabanUji);
    cy.get("#urutan").clear().type("99");

    // Submit form
    cy.get('#faqForm button[type="submit"]').click();

    // Assertion 1: Tutup popup SweetAlert2 'FAQ berhasil ditambahkan.'
    cy.get(".swal2-popup").should("be.visible").and("contain.text", "FAQ berhasil ditambahkan.");
    cy.get(".swal2-confirm").click();
    cy.get(".swal2-container").should("not.exist");

    // Assertion 2: FAQ baru muncul di tabel
    cy.contains(pertanyaanUji).should("be.visible");

    // Uji pencarian FAQ menggunakan input search
    cy.get('input[name="search"]').clear().type("beasiswa Cypress{enter}");
    cy.contains(pertanyaanUji).should("be.visible");

    // Cleanup: hapus FAQ uji agar pengujian repeatable
    cy.contains("tr", pertanyaanUji).find('button[title="Hapus"]').click();
    cy.get(".swal2-popup").should("be.visible").and("contain.text", "FAQ berhasil dihapus.");
    cy.get(".swal2-confirm").click();
    cy.get(".swal2-container").should("not.exist");
    cy.contains("td", pertanyaanUji).should("not.exist");
  });

  it("TC-AUTO-FAQ-02 (Negatif): Menampilkan pesan kosong saat mencari kata kunci FAQ yang tidak terdaftar", () => {
    // Ketik kata kunci yang tidak ada lalu tekan Enter
    cy.get('input[name="search"]').clear().type("KATA_KUNCI_TIDAK_ADA_99999{enter}");

    // Assertion: state kosong tampil dengan benar
    cy.contains("Belum ada data FAQ").should("be.visible");
    cy.contains("a", "Reset").should("be.visible");
  });
});
