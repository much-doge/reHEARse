import { describe, expect, it } from "vitest";

import { AskMikoProviderError, validateAskMikoReply } from "./ask-miko";

describe("Ask Miko learner reply validation", () => {
  it("normalizes a valid reply while preserving its visible wording", () => {
    expect(validateAskMikoReply({ contractVersion: "ask-miko-provider-reply.v1", replyText: "  Perhatikan fungsi kata setelah were.  " })).toEqual({
      contractVersion: "ask-miko-provider-reply.v1",
      replyText: "Perhatikan fungsi kata setelah were.",
    });
  });

  it("fails closed on malformed provider output and accepts long replies", () => {
    expect(() => validateAskMikoReply({ contractVersion: "other.v1", replyText: "hint" })).toThrowError(AskMikoProviderError);
    expect(() => validateAskMikoReply({ contractVersion: "ask-miko-provider-reply.v1", replyText: "   " })).toThrowError(AskMikoProviderError);
    expect(validateAskMikoReply({ contractVersion: "ask-miko-provider-reply.v1", replyText: "x".repeat(6001) }).replyText).toHaveLength(6001);
  });

  it("accepts a direct answer followed by an extended pedagogical explanation", () => {
    const replyText = `Jawabannya C, “please” perlu menjadi “pleased” karena setelah linking verb “were” kalimat ini membutuhkan adjective yang menggambarkan perasaan para siswa. Bayangkan kalimat ini sebagai jembatan: “were” menghubungkan subjek dengan keadaan yang mereka rasakan, jadi kata sesudahnya harus menamai keadaan itu. “Please” biasanya menyatakan tindakan menyenangkan orang lain, sedangkan “pleased” menggambarkan perasaan senang. Karena itu “The students were pleased with the result” menyampaikan makna yang utuh. Pilihan lain berada pada bagian kalimat yang sudah tersusun dengan benar, sehingga perubahan yang dibutuhkan ada pada bentuk kata tersebut.`;
    expect(validateAskMikoReply({ contractVersion: "ask-miko-provider-reply.v1", replyText })).toEqual({ contractVersion: "ask-miko-provider-reply.v1", replyText });
  });
});
