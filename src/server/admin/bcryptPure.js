import 'server-only';
import crypto from 'node:crypto';

/**
 * Implementación pura en JavaScript de OpenBSD BCrypt ($2a$ / $2b$)
 * Sin dependencias externas, 100% compatible con BCrypt.Net-Next y PostgreSQL pgcrypto extensions.crypt().
 */

const BCRYPT_BASE64 = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

const BCRYPT_BASE64_INDEX = new Int8Array(128).fill(-1);
for (let i = 0; i < BCRYPT_BASE64.length; i++) {
  BCRYPT_BASE64_INDEX[BCRYPT_BASE64.charCodeAt(i)] = i;
}

const P_ORIG = new Int32Array([
  0x243f6a88 | 0, 0x85a308d3 | 0, 0x13198a2e | 0, 0x03707344 | 0,
  0xa4093822 | 0, 0x299f31d0 | 0, 0x082efa98 | 0, 0xec4e6c89 | 0,
  0x452821e6 | 0, 0x38d01377 | 0, 0xbe5466cf | 0, 0x34e90c6c | 0,
  0xc0ac29b7 | 0, 0xc97c50dd | 0, 0x3f84d5b5 | 0, 0xb5470917 | 0,
  0x9216d5d9 | 0, 0x8979fb1b | 0
]);

const S_ORIG = new Int32Array([
  0xd1310ba6 | 0, 0x98dfb5ac | 0, 0x2ffd72db | 0, 0xd01adfb7 | 0,
  0xb8e1afed | 0, 0x6a267e96 | 0, 0xba7c9045 | 0, 0xf12c7f99 | 0,
  0x24a19947 | 0, 0xb3916cf7 | 0, 0x0801f2e2 | 0, 0x858efc16 | 0,
  0x636920d8 | 0, 0x71574e69 | 0, 0xa458fea3 | 0, 0xf4933d7e | 0,
  0x0d95748f | 0, 0x728eb658 | 0, 0x718bcd58 | 0, 0x82154aee | 0,
  0x7b54a41d | 0, 0xc25a59b5 | 0, 0x9c30d539 | 0, 0x2af26013 | 0,
  0xc5d1b023 | 0, 0x286085f0 | 0, 0xca417918 | 0, 0xb8db38ef | 0,
  0x8e79dcb0 | 0, 0x603a180e | 0, 0x6c9e0e8b | 0, 0xb01e8a3e | 0,
  0xd71577c1 | 0, 0xbd314b27 | 0, 0x78af2fda | 0, 0x55605c60 | 0,
  0xe65525f3 | 0, 0xaa55ab94 | 0, 0x57489862 | 0, 0x63e81440 | 0,
  0x55ca396a | 0, 0x2aab10b6 | 0, 0xb4cc5c34 | 0, 0x1141e8ce | 0,
  0xa15486af | 0, 0x7c72e993 | 0, 0xb3ee1411 | 0, 0x636fbc2a | 0,
  0x2ba9c55d | 0, 0x741831f6 | 0, 0xce5c3e16 | 0, 0x9b87931e | 0,
  0xafd6ba33 | 0, 0x6c24cf5c | 0, 0x7a325381 | 0, 0x28958677 | 0,
  0x3b8f4898 | 0, 0x6b4bb9af | 0, 0xc4bfe81b | 0, 0x66282193 | 0,
  0x61d809cc | 0, 0xfb21a991 | 0, 0x487cac60 | 0, 0x5dec8032 | 0,
  0xef845d5d | 0, 0xe98575b1 | 0, 0xdc262302 | 0, 0xeb651b88 | 0,
  0x23893e81 | 0, 0xd396acc5 | 0, 0x0f6d6ff3 | 0, 0x83f44239 | 0,
  0x2e0b4482 | 0, 0xa4842004 | 0, 0x69c8f04a | 0, 0x9e1f9b5e | 0,
  0x21c66842 | 0, 0xf6e96c9a | 0, 0x670c9c61 | 0, 0xabd388f0 | 0,
  0x6a51a0d2 | 0, 0xd8542f68 | 0, 0x960fa728 | 0, 0xab5133a3 | 0,
  0x6eef0b6c | 0, 0x137a3be4 | 0, 0xba3bf050 | 0, 0x7efb2a98 | 0,
  0xa1f1651d | 0, 0x39af0176 | 0, 0x66ca593e | 0, 0x82430e88 | 0,
  0x8cee8619 | 0, 0x456f9fb4 | 0, 0x7d84a5c3 | 0, 0x3b8b5ebe | 0,
  0xe06f75d8 | 0, 0x85c12073 | 0, 0x401a449f | 0, 0x56c16aa6 | 0,
  0x4ed3aa62 | 0, 0x363f7706 | 0, 0x1bfedf72 | 0, 0x429b023d | 0,
  0x37d0d724 | 0, 0xd00a1248 | 0, 0xdb0fead3 | 0, 0x49f1c09b | 0,
  0x075372c9 | 0, 0x80991b7b | 0, 0x25d479d8 | 0, 0xf6e8def7 | 0,
  0xe3fe501a | 0, 0xb6794c3b | 0, 0x976ce0bd | 0, 0x04c006ba | 0,
  0xc1a94fb6 | 0, 0x409f60c4 | 0, 0x5e5c9ec2 | 0, 0x196a2463 | 0,
  0x68fb6faf | 0, 0x3e6c53b5 | 0, 0x1339b2eb | 0, 0x3b52ec6f | 0,
  0x6dfc511f | 0, 0x9b30952c | 0, 0xcc814544 | 0, 0xaf5ebd09 | 0,
  0xbee3d004 | 0, 0xde334afd | 0, 0x660f2807 | 0, 0x192e4bb3 | 0,
  0xc0cba857 | 0, 0x45c8740f | 0, 0xd20b5f39 | 0, 0xb9d3fbdb | 0,
  0x5579c0bd | 0, 0x1a60320a | 0, 0xd6a100c6 | 0, 0x402c7279 | 0,
  0x679f25fe | 0, 0xfb1fa3cc | 0, 0x8ea5e9f8 | 0, 0xdb3222f8 | 0,
  0x3c7516df | 0, 0xfd616b15 | 0, 0x2f501ec8 | 0, 0xad0552ab | 0,
  0x323db5fa | 0, 0xfd238760 | 0, 0x53317b48 | 0, 0x3e00df82 | 0,
  0x9e5c57bb | 0, 0xca6f8ca0 | 0, 0x1a87562e | 0, 0xdf1769db | 0,
  0xd542a8f6 | 0, 0x287effc3 | 0, 0xac6732c6 | 0, 0x8c4f5573 | 0,
  0x695b27b0 | 0, 0xbbca58c8 | 0, 0xe1ffa35d | 0, 0xb8f011a0 | 0,
  0x10fa3d98 | 0, 0xfd2183b8 | 0, 0x4afcb56c | 0, 0x2dd1d35b | 0,
  0x9a53e479 | 0, 0xb6f84565 | 0, 0xd28e49bc | 0, 0x4bfb9790 | 0,
  0xe1ddf2da | 0, 0xa4cb7e33 | 0, 0x62fb1341 | 0, 0xcee4c6e8 | 0,
  0xef20cada | 0, 0x36774c01 | 0, 0xd07e9efe | 0, 0x2bf11fb4 | 0,
  0x95dbda4d | 0, 0xae909198 | 0, 0xeaad8e71 | 0, 0x6b93d5a0 | 0,
  0xd08ed1d0 | 0, 0xafc725e0 | 0, 0x8e3c5b2f | 0, 0x8e7594b7 | 0,
  0x8ff6e2fb | 0, 0xf2122b64 | 0, 0x8888b812 | 0, 0x900df01c | 0,
  0x4fad5ea0 | 0, 0x688fc31c | 0, 0xd1cff191 | 0, 0xb3a8c1ad | 0,
  0x2f2f2218 | 0, 0xbe0e1777 | 0, 0xea752dfe | 0, 0x8b021fa1 | 0,
  0xe5a0cc0f | 0, 0xb56f74e8 | 0, 0x18acf3d6 | 0, 0xce89e299 | 0,
  0xb4a84fe0 | 0, 0xfd13e0b7 | 0, 0x7cc43b81 | 0, 0xd2ada8d9 | 0,
  0x165fa266 | 0, 0x80957705 | 0, 0x93cc7314 | 0, 0x211a1477 | 0,
  0xe6ad2065 | 0, 0x77b5fa86 | 0, 0xc75442f5 | 0, 0xfb9d35cf | 0,
  0xebcdaf0c | 0, 0x7b3e89a0 | 0, 0xd6411bd3 | 0, 0xae1e7e49 | 0,
  0x00250e2d | 0, 0x2071b35e | 0, 0x226800bb | 0, 0x57b8e0af | 0,
  0x2464369b | 0, 0xf009b91e | 0, 0x5563911d | 0, 0x59dfa6aa | 0,
  0x78c14389 | 0, 0xd95a537f | 0, 0x207d5ba2 | 0, 0x02e5b9c5 | 0,
  0x83260376 | 0, 0x6295cfa9 | 0, 0x11c81968 | 0, 0x4e734a41 | 0,
  0xb3472dca | 0, 0x7b14a94a | 0, 0x1b510052 | 0, 0x9a532915 | 0,
  0xd60f573f | 0, 0xbc9bc6e4 | 0, 0x2b60a476 | 0, 0x81e67400 | 0,
  0x08ba6fb5 | 0, 0x571be91f | 0, 0xf296ec6b | 0, 0x2a0dd915 | 0,
  0xb6636521 | 0, 0xe7b9f9b6 | 0, 0xff34052e | 0, 0xc5855664 | 0,
  0x53b02d5d | 0, 0xa99f8fa1 | 0, 0x08ba4799 | 0, 0x6e85076a | 0,
  0x4b7a70e9 | 0, 0xb5b32944 | 0, 0xdb75092e | 0, 0xc4192623 | 0,
  0xad6ea6b0 | 0, 0x49a7df7d | 0, 0x9cee60b8 | 0, 0x8fedb266 | 0,
  0xecaa8c71 | 0, 0x699a17ff | 0, 0x5664526c | 0, 0xc2b19ee1 | 0,
  0x193602a5 | 0, 0x75094c29 | 0, 0xa0591340 | 0, 0xe4183a3e | 0,
  0x3f54989a | 0, 0x5b429d65 | 0, 0x6b8fe4d6 | 0, 0x99f73fd6 | 0,
  0xa1d29c07 | 0, 0xefe830f5 | 0, 0x4d2d38e6 | 0, 0xf0255dc1 | 0,
  0x4cdd2086 | 0, 0x8470eb26 | 0, 0x6382e9c6 | 0, 0x021ecc5e | 0,
  0x09686b3f | 0, 0x3ebaefc9 | 0, 0x3c971814 | 0, 0x6b6a70a1 | 0,
  0x687f3584 | 0, 0x52a0e286 | 0, 0xb79c5305 | 0, 0xaa500737 | 0,
  0x3e07841c | 0, 0x7fdeae5c | 0, 0x8e7d44ec | 0, 0x5716f2b8 | 0,
  0xb03ada37 | 0, 0xf0500c0d | 0, 0xf01c1f04 | 0, 0x0200b3ff | 0,
  0xae0cf51a | 0, 0x3cb574b2 | 0, 0x25837a58 | 0, 0xdc0921bd | 0,
  0xd19113f9 | 0, 0x7ca92ff6 | 0, 0x94324773 | 0, 0x22f54701 | 0,
  0x3ae5e581 | 0, 0x37c2dadc | 0, 0xc8b57634 | 0, 0x9af3dda7 | 0,
  0xa9446146 | 0, 0x0fd0030e | 0, 0xecc8c73e | 0, 0xa4751e41 | 0,
  0xe238cd99 | 0, 0x3bea0e2f | 0, 0x3280bba1 | 0, 0x183eb331 | 0,
  0x4e548b38 | 0, 0x4f6db908 | 0, 0x6f420d03 | 0, 0xf60a04bf | 0,
  0x2cb81290 | 0, 0x24977c79 | 0, 0x5679b072 | 0, 0xbcaf89af | 0,
  0xde9a771f | 0, 0xd9930810 | 0, 0xb38bae12 | 0, 0xdccf3f2e | 0,
  0x5512721f | 0, 0x2e6b7124 | 0, 0x501adde6 | 0, 0x9f84cd87 | 0,
  0x7a584718 | 0, 0x7408da17 | 0, 0xbc9f9abc | 0, 0xe94b7d8c | 0,
  0xec7aec3a | 0, 0xdb851dfa | 0, 0x63094366 | 0, 0xc464c3d2 | 0,
  0xef1c1847 | 0, 0x3215d908 | 0, 0xdd433b37 | 0, 0x24c2ba16 | 0,
  0x12a14d43 | 0, 0x2a65c451 | 0, 0x50940002 | 0, 0x133ae4dd | 0,
  0x71dff89e | 0, 0x10314e55 | 0, 0x81ac77d6 | 0, 0x5f11199b | 0,
  0x043556f1 | 0, 0xd7a3c76b | 0, 0x3c11183b | 0, 0x5924a509 | 0,
  0xf28fe6ed | 0, 0x97f1fbfa | 0, 0x9ebabf2c | 0, 0x1e153c6e | 0,
  0x86e34570 | 0, 0xeae96fb1 | 0, 0x860e5e0a | 0, 0x5a3e2ab3 | 0,
  0x771fe71c | 0, 0x4e3d06fa | 0, 0x2965dcb9 | 0, 0x99e71d0f | 0,
  0x803e89d6 | 0, 0x5266c825 | 0, 0x2e4cc978 | 0, 0x9c10b36a | 0,
  0xc6150eba | 0, 0x94e2ea78 | 0, 0xa5fc3c53 | 0, 0x1e0a2df4 | 0,
  0xf2f74ea7 | 0, 0x361d2b3d | 0, 0x1939260f | 0, 0x19c27960 | 0,
  0x5223a708 | 0, 0xf71312b6 | 0, 0xebadfe6e | 0, 0xeac31f66 | 0,
  0xe3bc4595 | 0, 0xa67bc883 | 0, 0xb17f37d1 | 0, 0x018cff28 | 0,
  0xc332ddef | 0, 0xbe6c5aa5 | 0, 0x65582185 | 0, 0x68ab9802 | 0,
  0xeecea50f | 0, 0xdb2f953b | 0, 0x2aef7dad | 0, 0x5b6e2f84 | 0,
  0x1521b628 | 0, 0x29076170 | 0, 0xecdd4775 | 0, 0x619f1510 | 0,
  0x13cca830 | 0, 0xeb61bd96 | 0, 0x0334fe1e | 0, 0xaa0363cf | 0,
  0xb5735c90 | 0, 0x4c70a239 | 0, 0xd59e9e0b | 0, 0xcbaade14 | 0,
  0xeecc86bc | 0, 0x60622ca7 | 0, 0x9cab5cab | 0, 0xb2f3846e | 0,
  0x648b1eaf | 0, 0x19bdf0ca | 0, 0xa02369b9 | 0, 0x655abb50 | 0,
  0x40685a32 | 0, 0x3c2ab4b3 | 0, 0x319ee9d5 | 0, 0xc021b8f7 | 0,
  0x9b540b19 | 0, 0x875fa099 | 0, 0x95f7997e | 0, 0x623d7da8 | 0,
  0xf837889a | 0, 0x97e32d77 | 0, 0x11ed935f | 0, 0x16681281 | 0,
  0x0e358829 | 0, 0xc7e61fd6 | 0, 0x96dedfa1 | 0, 0x7858ba99 | 0,
  0x57f584a5 | 0, 0x1b227263 | 0, 0x9b83c3ff | 0, 0x1ac24696 | 0,
  0xcdb30aeb | 0, 0x532e3054 | 0, 0x8fd948e4 | 0, 0x6dbc3128 | 0,
  0x58ebf2ef | 0, 0x34c6ffea | 0, 0xfe28ed61 | 0, 0xee7c3c73 | 0,
  0x5d4a14d9 | 0, 0xe864b7e3 | 0, 0x42105d14 | 0, 0x203e13e0 | 0,
  0x45eee2b6 | 0, 0xa3aaabea | 0, 0xdb6c4f15 | 0, 0xfacb4fd0 | 0,
  0xc742f442 | 0, 0xef6abbb5 | 0, 0x654f3b1d | 0, 0x41cd2105 | 0,
  0xd81e799e | 0, 0x86854dc7 | 0, 0xe44b476a | 0, 0x3d816250 | 0,
  0xcf62a1f2 | 0, 0x5b8d2646 | 0, 0xfc8883a0 | 0, 0xc1c7b6a3 | 0,
  0x7f1524c3 | 0, 0x69cb7492 | 0, 0x47848a0b | 0, 0x5692b285 | 0,
  0x095bbf00 | 0, 0xad19489d | 0, 0x1462b174 | 0, 0x23820e00 | 0,
  0x58428d2a | 0, 0x0c55f5ea | 0, 0x1dadf43e | 0, 0x233f7061 | 0,
  0x3372f092 | 0, 0x8d937e41 | 0, 0xd65fecf1 | 0, 0x6c223bdb | 0,
  0x7cde3759 | 0, 0xcbee7460 | 0, 0x4085f2a7 | 0, 0xce77326e | 0,
  0xa6078084 | 0, 0x19f8509e | 0, 0xe8efd855 | 0, 0x61d99735 | 0,
  0xa969a7aa | 0, 0xc50c06c2 | 0, 0x5a04abfc | 0, 0x800bcadc | 0,
  0x9e447a2e | 0, 0xc3453484 | 0, 0xfdd56705 | 0, 0x0e1e9ec9 | 0,
  0xdb73dbd3 | 0, 0x105588cd | 0, 0x675fda79 | 0, 0xe3674340 | 0,
  0xc5c43465 | 0, 0x713e38d8 | 0, 0x3d28f89e | 0, 0xf16dff20 | 0,
  0x153e21e7 | 0, 0x8fb03d4a | 0, 0xe6e39f2b | 0, 0xdb83adf7 | 0,
  0xe93d5a68 | 0, 0x948140f7 | 0, 0xf64c261c | 0, 0x94692934 | 0,
  0x411520f7 | 0, 0x7602d4f7 | 0, 0xbcf46b2e | 0, 0xd4a20068 | 0,
  0xd4082471 | 0, 0x3320f46a | 0, 0x43b7d4b7 | 0, 0x500061af | 0,
  0x1e39f62e | 0, 0x97244546 | 0, 0x14214f74 | 0, 0xbf8b8840 | 0,
  0x4d95fc1d | 0, 0x96b591af | 0, 0x70f4ddd3 | 0, 0x66a02f45 | 0,
  0xbfbc09ec | 0, 0x03bd9785 | 0, 0x7fac6dd0 | 0, 0x31cb8504 | 0,
  0x96eb27b3 | 0, 0x55fd3941 | 0, 0xda2547e6 | 0, 0xabca0a9a | 0,
  0x28507825 | 0, 0x530429f4 | 0, 0x0a2c86da | 0, 0xe9b66dfb | 0,
  0x68dc1462 | 0, 0xd7486900 | 0, 0x680ec0a4 | 0, 0x27a18dee | 0,
  0x4f3ffea2 | 0, 0xe887ad8c | 0, 0xb58ce006 | 0, 0x7af4d6b6 | 0,
  0xaace1e7c | 0, 0xd3375fec | 0, 0xce78a399 | 0, 0x406b2a42 | 0,
  0x20fe9e35 | 0, 0xd9f385b9 | 0, 0xee39d7ab | 0, 0x3b124e8b | 0,
  0x1dc9faf7 | 0, 0x4b6d1856 | 0, 0x26a36631 | 0, 0xeae397b2 | 0,
  0x3a6efa74 | 0, 0xdd5b4332 | 0, 0x6841e7f7 | 0, 0xca7820fb | 0,
  0xfb0af54e | 0, 0xd8feb397 | 0, 0x454056ac | 0, 0xba489527 | 0,
  0x55533a3a | 0, 0x20838d87 | 0, 0xfe6ba9b7 | 0, 0xd096954b | 0,
  0x55a867bc | 0, 0xa1159a58 | 0, 0xcca92963 | 0, 0x99e1db33 | 0,
  0xa62a4a56 | 0, 0x3f3125f9 | 0, 0x5ef47e1c | 0, 0x9029317c | 0,
  0xfdf8e802 | 0, 0x04272f70 | 0, 0x80bb155c | 0, 0x05282ce3 | 0,
  0x95c11548 | 0, 0xe4c66d22 | 0, 0x48c1133f | 0, 0xc70f86dc | 0,
  0x07f9c9ee | 0, 0x41041f0f | 0, 0x404779a4 | 0, 0x5d886e17 | 0,
  0x325f51eb | 0, 0xd59bc0d1 | 0, 0xf2bcc18f | 0, 0x41113564 | 0,
  0x257b7834 | 0, 0x602a9c60 | 0, 0xdff8e8a3 | 0, 0x1f636c1b | 0,
  0x0e12b4c2 | 0, 0x02e1329e | 0, 0xaf664fd1 | 0, 0xcad18115 | 0,
  0x6b2395e0 | 0, 0x333e92e1 | 0, 0x3b240b62 | 0, 0xeebeb922 | 0,
  0x85b2a20e | 0, 0xe6ba0d99 | 0, 0xde720c8c | 0, 0x2da2f728 | 0,
  0xd0127845 | 0, 0x95b794fd | 0, 0x647d0862 | 0, 0xe7ccf5f0 | 0,
  0x5449a36f | 0, 0x877d48fa | 0, 0xc39dfd27 | 0, 0xf33e8d1e | 0,
  0x0a476341 | 0, 0x992eff74 | 0, 0x3a6f6eab | 0, 0xf4f8fd37 | 0,
  0xa812dc60 | 0, 0xa1ebddf8 | 0, 0x991be14c | 0, 0xdb6e6b0d | 0,
  0xc67b5510 | 0, 0x6d672c37 | 0, 0x2765d43b | 0, 0xdcd0e804 | 0,
  0xf1290dc7 | 0, 0xcc00ffa3 | 0, 0xb5390f92 | 0, 0x690fed0b | 0,
  0x667b9ffb | 0, 0xcedb7d9c | 0, 0xa091cf0b | 0, 0xd9155ea3 | 0,
  0xbb132f88 | 0, 0x515bad24 | 0, 0x7b9479bf | 0, 0x763bd6eb | 0,
  0x37392eb3 | 0, 0xcc115979 | 0, 0x8026e297 | 0, 0xf42e312d | 0,
  0x6842ada7 | 0, 0xc66a2b3b | 0, 0x12754ccc | 0, 0x782ef11c | 0,
  0x6a124237 | 0, 0xb79251e7 | 0, 0x06a1bbe6 | 0, 0x4bfb6350 | 0,
  0x1a6b1018 | 0, 0x11caedfa | 0, 0x3d25bdd8 | 0, 0xe2e1c3c9 | 0,
  0x44421659 | 0, 0x0a121386 | 0, 0xd90cec6e | 0, 0xd5abea2a | 0,
  0x64af674e | 0, 0xda86a85f | 0, 0xbebfe988 | 0, 0x64e4c3fe | 0,
  0x9dbc8057 | 0, 0xf0f7c086 | 0, 0x60787bf8 | 0, 0x6003604d | 0,
  0xd1fd8346 | 0, 0xf6381fb0 | 0, 0x7745ae04 | 0, 0xd736fccc | 0,
  0x83426b33 | 0, 0xf01eab71 | 0, 0xb0804187 | 0, 0x3c005e5f | 0,
  0x77a057be | 0, 0xbde8ae24 | 0, 0x55464299 | 0, 0xbf582e61 | 0,
  0x4e58f48f | 0, 0xf2ddfda2 | 0, 0xf474ef38 | 0, 0x8789bdc2 | 0,
  0x5366f9c3 | 0, 0xc8b38e74 | 0, 0xb475f255 | 0, 0x46fcd9b9 | 0,
  0x7aeb2661 | 0, 0x8b1ddf84 | 0, 0x846a0e79 | 0, 0x915f95e2 | 0,
  0x466e598e | 0, 0x20b45770 | 0, 0x8cd55591 | 0, 0xc902de4c | 0,
  0xb90bace1 | 0, 0xbb8205d0 | 0, 0x11a86248 | 0, 0x7574a99e | 0,
  0xb77f19b6 | 0, 0xe0a9dc09 | 0, 0x662d09a1 | 0, 0xc4324633 | 0,
  0xe85a1f02 | 0, 0x09f0be8c | 0, 0x4a99a025 | 0, 0x1d6efe10 | 0,
  0x1ab93d1d | 0, 0x0ba5a4df | 0, 0xa186f20f | 0, 0x2868f169 | 0,
  0xdcb7da83 | 0, 0x573906fe | 0, 0xa1e2ce9b | 0, 0x4fcd7f52 | 0,
  0x50115e01 | 0, 0xa70683fa | 0, 0xa002b5c4 | 0, 0x0de6d027 | 0,
  0x9af88c27 | 0, 0x773f8641 | 0, 0xc3604c06 | 0, 0x61a806b5 | 0,
  0xf0177a28 | 0, 0xc0f586e0 | 0, 0x006058aa | 0, 0x30dc7d62 | 0,
  0x11e69ed7 | 0, 0x2338ea63 | 0, 0x53c2dd94 | 0, 0xc2c21634 | 0,
  0xbbcbee56 | 0, 0x90bcb6de | 0, 0xebfc7da1 | 0, 0xce591d76 | 0,
  0x6f05e409 | 0, 0x4b7c0188 | 0, 0x39720a3d | 0, 0x7c927c24 | 0,
  0x86e3725f | 0, 0x724d9db9 | 0, 0x1ac15bb4 | 0, 0xd39eb8fc | 0,
  0xed545578 | 0, 0x08fca5b5 | 0, 0xd83d7cd3 | 0, 0x4dad0fc4 | 0,
  0x1e50ef5e | 0, 0xb161e6f8 | 0, 0xa28514d9 | 0, 0x6c51133c | 0,
  0x6fd5c7e7 | 0, 0x56e14ec4 | 0, 0x362abfce | 0, 0xddc6c837 | 0,
  0xd79a3234 | 0, 0x92638212 | 0, 0x670efa8e | 0, 0x406000e0 | 0,
  0x3a39ce37 | 0, 0xd3faf5cf | 0, 0xabc27737 | 0, 0x5ac52d1b | 0,
  0x5cb0679e | 0, 0x4fa33742 | 0, 0xd3822740 | 0, 0x99bc9bbe | 0,
  0xd5118e9d | 0, 0xbf0f7315 | 0, 0xd62d1c7e | 0, 0xc700c47b | 0,
  0xb78c1b6b | 0, 0x21a19045 | 0, 0xb26eb1be | 0, 0x6a366eb4 | 0,
  0x5748ab2f | 0, 0xbc946e79 | 0, 0xc6a376d2 | 0, 0x6549c2c8 | 0,
  0x530ff8ee | 0, 0x468dde7d | 0, 0xd5730a1d | 0, 0x4cd04dc6 | 0,
  0x2939bbdb | 0, 0xa9ba4650 | 0, 0xac9526e8 | 0, 0xbe5ee304 | 0,
  0xa1fad5f0 | 0, 0x6a2d519a | 0, 0x63ef8ce2 | 0, 0x9a86ee22 | 0,
  0xc089c2b8 | 0, 0x43242ef6 | 0, 0xa51e03aa | 0, 0x9cf2d0a4 | 0,
  0x83c061ba | 0, 0x9be96a4d | 0, 0x8fe51550 | 0, 0xba645bd6 | 0,
  0x2826a2f9 | 0, 0xa73a3ae1 | 0, 0x4ba99586 | 0, 0xef5562e9 | 0,
  0xc72fefd3 | 0, 0xf752f7da | 0, 0x3f046f69 | 0, 0x77fa0a59 | 0,
  0x80e4a915 | 0, 0x87b08601 | 0, 0x9b09e6ad | 0, 0x3b3ee593 | 0,
  0xe990fd5a | 0, 0x9e34d797 | 0, 0x2cf0b7d9 | 0, 0x022b8b51 | 0,
  0x96d5ac3a | 0, 0x017da67d | 0, 0xd1cf3ed6 | 0, 0x7c7d2d28 | 0,
  0x1f9f25cf | 0, 0xadf2b89b | 0, 0x5ad6b472 | 0, 0x5a88f54c | 0,
  0xe029ac71 | 0, 0xe019a5e6 | 0, 0x47b0acfd | 0, 0xed93fa9b | 0,
  0xe8d3c48d | 0, 0x283b57cc | 0, 0xf8d56629 | 0, 0x79132e28 | 0,
  0x785f0191 | 0, 0xed756055 | 0, 0xf7960e44 | 0, 0xe3d35e8c | 0,
  0x15056dd4 | 0, 0x88f46dba | 0, 0x03a16125 | 0, 0x0564f0bd | 0,
  0xc3eb9e15 | 0, 0x3c9057a2 | 0, 0x97271aec | 0, 0xa93a072a | 0,
  0x1b3f6d9b | 0, 0x1e6321f5 | 0, 0xf59c66fb | 0, 0x26dcf319 | 0,
  0x7533d928 | 0, 0xb155fdf5 | 0, 0x03563482 | 0, 0x8aba3cbb | 0,
  0x28517711 | 0, 0xc20ad9f8 | 0, 0xabcc5167 | 0, 0xccad925f | 0,
  0x4de81751 | 0, 0x3830dc8e | 0, 0x379d5862 | 0, 0x9320f991 | 0,
  0xea7a90c2 | 0, 0xfb3e7bce | 0, 0x5121ce64 | 0, 0x774fbe32 | 0,
  0xa8b6e37e | 0, 0xc3293d46 | 0, 0x48de5369 | 0, 0x6413e680 | 0,
  0xa2ae0810 | 0, 0xdd6db224 | 0, 0x69852dfd | 0, 0x09072166 | 0,
  0xb39a460a | 0, 0x6445c0dd | 0, 0x586cdecf | 0, 0x1c20c8ae | 0,
  0x5bbef7dd | 0, 0x1b588d40 | 0, 0xccd2017f | 0, 0x6bb4e3bb | 0,
  0xdda26a7e | 0, 0x3a59ff45 | 0, 0x3e350a44 | 0, 0xbcb4cdd5 | 0,
  0x72eacea8 | 0, 0xfa6484bb | 0, 0x8d6612ae | 0, 0xbf3c6f47 | 0,
  0xd29be463 | 0, 0x542f5d9e | 0, 0xaec2771b | 0, 0xf64e6370 | 0,
  0x740e0d8d | 0, 0xe75b1357 | 0, 0xf8721671 | 0, 0xaf537d5d | 0,
  0x4040cb08 | 0, 0x4eb4e2cc | 0, 0x34d2466a | 0, 0x0115af84 | 0,
  0xe1b00428 | 0, 0x95983a1d | 0, 0x06b89fb4 | 0, 0xce6ea048 | 0,
  0x6f3f3b82 | 0, 0x3520ab82 | 0, 0x011a1d4b | 0, 0x277227f8 | 0,
  0x611560b1 | 0, 0xe7933fdc | 0, 0xbb3a792b | 0, 0x344525bd | 0,
  0xa08839e1 | 0, 0x51ce794b | 0, 0x2f32c9b7 | 0, 0xa01fbac9 | 0,
  0xe01cc87e | 0, 0xbcc7d1f6 | 0, 0xcf0111c3 | 0, 0xa1e8aac7 | 0,
  0x1a908749 | 0, 0xd44fbd9a | 0, 0xd0dadecb | 0, 0xd50ada38 | 0,
  0x0339c32a | 0, 0xc6913667 | 0, 0x8df9317c | 0, 0xe0b12b4f | 0,
  0xf79e59b7 | 0, 0x43f5bb3a | 0, 0xf2d519ff | 0, 0x27d9459c | 0,
  0xbf97222c | 0, 0x15e6fc2a | 0, 0x0f91fc71 | 0, 0x9b941525 | 0,
  0xfae59361 | 0, 0xceb69ceb | 0, 0xc2a86459 | 0, 0x12baa8d1 | 0,
  0xb6c1075e | 0, 0xe3056a0c | 0, 0x10d25065 | 0, 0xcb03a442 | 0,
  0xe0ec6e0e | 0, 0x1698db3b | 0, 0x4c98a0be | 0, 0x3278e964 | 0,
  0x9f1f9532 | 0, 0xe0d392df | 0, 0xd3a0342b | 0, 0x8971f21e | 0,
  0x1b0a7441 | 0, 0x4ba3348c | 0, 0xc5be7120 | 0, 0xc37632d8 | 0,
  0xdf359f8d | 0, 0x9b992f2e | 0, 0xe60b6f47 | 0, 0x0fe3f11d | 0,
  0xe54cda54 | 0, 0x1edad891 | 0, 0xce6279cf | 0, 0xcd3e7e6f | 0,
  0x1618b166 | 0, 0xfd2c1d05 | 0, 0x848fd2c5 | 0, 0xf6fb2299 | 0,
  0xf523f357 | 0, 0xa6327623 | 0, 0x93a83531 | 0, 0x56cccd02 | 0,
  0xacf08162 | 0, 0x5a75ebb5 | 0, 0x6e163697 | 0, 0x88d273cc | 0,
  0xde966292 | 0, 0x81b949d0 | 0, 0x4c50901b | 0, 0x71c65614 | 0,
  0xe6c6c7bd | 0, 0x327a140a | 0, 0x45e1d006 | 0, 0xc3f27b9a | 0,
  0xc9aa53fd | 0, 0x62a80f00 | 0, 0xbb25bfe2 | 0, 0x35bdd2f6 | 0,
  0x71126905 | 0, 0xb2040222 | 0, 0xb6cbcf7c | 0, 0xcd769c2b | 0,
  0x53113ec0 | 0, 0x1640e3d3 | 0, 0x38abbd60 | 0, 0x2547adf0 | 0,
  0xba38209c | 0, 0xf746ce76 | 0, 0x77afa1c5 | 0, 0x20756060 | 0,
  0x85cbfe4e | 0, 0x8ae88dd8 | 0, 0x7aaaf9b0 | 0, 0x4cf9aa7e | 0,
  0x1948c25c | 0, 0x02fb8a8c | 0, 0x01c36ae4 | 0, 0xd6ebe1f9 | 0,
  0x90d4f869 | 0, 0xa65cdea0 | 0, 0x3f09252d | 0, 0xc208e69f | 0,
  0xb74e6132 | 0, 0xce77e25b | 0, 0x578fdfe3 | 0, 0x3ac372e6 | 0
]);

const C_ORIG = new Int32Array([
  0x4f727068 | 0, 0x65616e42 | 0, 0x65686f6c | 0,
  0x64657253 | 0, 0x63727944 | 0, 0x6f756274 | 0
]);

function encodeBase64(bytes, len) {
  let off = 0;
  let rs = '';
  while (off < len) {
    const c1 = bytes[off++] & 0xff;
    rs += BCRYPT_BASE64[(c1 >> 2) & 0x3f];
    let c1Rem = (c1 & 0x03) << 4;
    if (off >= len) {
      rs += BCRYPT_BASE64[c1Rem & 0x3f];
      break;
    }
    const c2 = bytes[off++] & 0xff;
    c1Rem |= (c2 >> 4) & 0x0f;
    rs += BCRYPT_BASE64[c1Rem & 0x3f];
    let c2Rem = (c2 & 0x0f) << 2;
    if (off >= len) {
      rs += BCRYPT_BASE64[c2Rem & 0x3f];
      break;
    }
    const c3 = bytes[off++] & 0xff;
    c2Rem |= (c3 >> 6) & 0x03;
    rs += BCRYPT_BASE64[c2Rem & 0x3f];
    rs += BCRYPT_BASE64[c3 & 0x3f];
  }
  return rs;
}

function decodeBase64(str, maxolen) {
  const out = new Uint8Array(maxolen);
  let off = 0;
  let olen = 0;
  const slen = str.length;

  const char64 = (ch) => {
    const code = ch.charCodeAt(0);
    return code >= 0 && code < 128 ? BCRYPT_BASE64_INDEX[code] : -1;
  };

  while (off < slen - 1 && olen < maxolen) {
    const c1 = char64(str[off++]);
    const c2 = char64(str[off++]);
    if (c1 === -1 || c2 === -1) break;
    out[olen++] = ((c1 << 2) | ((c2 & 0x30) >> 4)) & 0xff;
    if (olen >= maxolen || off >= slen) break;

    const c3 = char64(str[off++]);
    if (c3 === -1) break;
    out[olen++] = (((c2 & 0x0f) << 4) | ((c3 & 0x3c) >> 2)) & 0xff;
    if (olen >= maxolen || off >= slen) break;

    const c4 = char64(str[off++]);
    if (c4 === -1) break;
    out[olen++] = (((c3 & 0x03) << 6) | c4) & 0xff;
  }
  return out;
}

function streamToWord(data, offp) {
  let word = 0;
  let off = offp.value;
  for (let i = 0; i < 4; i++) {
    word = (word << 8) | (data[off] & 0xff);
    off = (off + 1) % data.length;
  }
  offp.value = off;
  return word | 0;
}

function encipher(P, S, lr, off) {
  let l = lr[off];
  let r = lr[off + 1];
  l ^= P[0];
  for (let i = 0; i < 16; i += 2) {
    let n = S[(l >>> 24) & 0xff];
    n = (n + S[0x100 | ((l >>> 16) & 0xff)]) | 0;
    n ^= S[0x200 | ((l >>> 8) & 0xff)];
    n = (n + S[0x300 | (l & 0xff)]) | 0;
    r ^= n ^ P[i + 1];

    n = S[(r >>> 24) & 0xff];
    n = (n + S[0x100 | ((r >>> 16) & 0xff)]) | 0;
    n ^= S[0x200 | ((r >>> 8) & 0xff)];
    n = (n + S[0x300 | (r & 0xff)]) | 0;
    l ^= n ^ P[i + 2];
  }
  lr[off] = r ^ P[17];
  lr[off + 1] = l;
}

function keySchedule(P, S, key) {
  const keyOff = { value: 0 };
  for (let i = 0; i < 18; i++) {
    P[i] ^= streamToWord(key, keyOff);
  }
  const lr = new Int32Array(2);
  for (let i = 0; i < 18; i += 2) {
    encipher(P, S, lr, 0);
    P[i] = lr[0];
    P[i + 1] = lr[1];
  }
  for (let i = 0; i < 1024; i += 2) {
    encipher(P, S, lr, 0);
    S[i] = lr[0];
    S[i + 1] = lr[1];
  }
}

function eksKeySchedule(P, S, data, key) {
  const keyOff = { value: 0 };
  const dataOff = { value: 0 };
  for (let i = 0; i < 18; i++) {
    P[i] ^= streamToWord(key, keyOff);
  }
  const lr = new Int32Array(2);
  for (let i = 0; i < 18; i += 2) {
    lr[0] ^= streamToWord(data, dataOff);
    lr[1] ^= streamToWord(data, dataOff);
    encipher(P, S, lr, 0);
    P[i] = lr[0];
    P[i + 1] = lr[1];
  }
  for (let i = 0; i < 1024; i += 2) {
    lr[0] ^= streamToWord(data, dataOff);
    lr[1] ^= streamToWord(data, dataOff);
    encipher(P, S, lr, 0);
    S[i] = lr[0];
    S[i + 1] = lr[1];
  }
}

function cryptRaw(passwordBytes, saltBytes, logRounds) {
  const P = new Int32Array(P_ORIG);
  const S = new Int32Array(S_ORIG);
  const rounds = 1 << logRounds;

  eksKeySchedule(P, S, saltBytes, passwordBytes);
  for (let i = 0; i < rounds; i++) {
    keySchedule(P, S, passwordBytes);
    keySchedule(P, S, saltBytes);
  }

  const cdata = new Int32Array(C_ORIG);
  for (let i = 0; i < 64; i++) {
    for (let j = 0; j < 6; j += 2) {
      encipher(P, S, cdata, j);
    }
  }

  const out = new Uint8Array(24);
  for (let i = 0; i < 6; i++) {
    out[i * 4] = (cdata[i] >>> 24) & 0xff;
    out[i * 4 + 1] = (cdata[i] >>> 16) & 0xff;
    out[i * 4 + 2] = (cdata[i] >>> 8) & 0xff;
    out[i * 4 + 3] = cdata[i] & 0xff;
  }
  return out;
}

function passwordToBytes(password) {
  const utf8 = Buffer.from(String(password ?? ''), 'utf8');
  // BCrypt truncates at 72 bytes and includes a trailing NUL byte in key stream (up to 72 bytes)
  const truncated = utf8.length >= 72 ? utf8.subarray(0, 72) : utf8;
  const withNull = new Uint8Array(truncated.length < 72 ? truncated.length + 1 : 72);
  withNull.set(truncated);
  return withNull;
}

export function hashPasswordBcrypt(password, workFactor = 11) {
  if (typeof password !== 'string' || password.length === 0) {
    throw new Error('La contraseña no puede estar vacía.');
  }
  const rounds = Math.min(Math.max(Number(workFactor) || 11, 4), 14);
  const saltBytes = crypto.randomBytes(16);
  const saltEncoded = encodeBase64(saltBytes, 16);
  const digest = cryptRaw(passwordToBytes(password), saltBytes, rounds);
  const hashEncoded = encodeBase64(digest, 23);
  const roundsStr = String(rounds).padStart(2, '0');
  return `$2a$${roundsStr}$${saltEncoded}${hashEncoded}`;
}

export function verifyPasswordBcrypt(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const trimmed = storedHash.trim();
  const match = /^\$(2[abxy]?)\$(\d{2})\$([./A-Za-z0-9]{22})([./A-Za-z0-9]{31})$/.exec(trimmed);
  if (!match) return false;

  const [, version, roundsStr, saltPart] = match;
  const rounds = Number.parseInt(roundsStr, 10);
  if (Number.isNaN(rounds) || rounds < 4 || rounds > 31) return false;

  const saltBytes = decodeBase64(saltPart, 16);
  const digest = cryptRaw(passwordToBytes(password), saltBytes, rounds);
  const computed = `$${version}$${roundsStr}$${saltPart}${encodeBase64(digest, 23)}`;

  const a = Buffer.from(computed, 'utf8');
  const b = Buffer.from(trimmed, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
