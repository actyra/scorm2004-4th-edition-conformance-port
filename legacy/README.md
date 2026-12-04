# Preserved original: ADL SCORM 2004 4th Edition Test Suite Version 1.0 (Self Test)

This folder holds unmodified copies of the original ADL software that the TypeScript port in `../port/` translates.

## Why these files are here

- **The publisher is gone.** The ADL Initiative, which published SCORM and its test suites, has been formally sunset
  ("The ADL Initiative has been formally sunset.", https://adlnet.github.io/dodireference/, checked 2026-11-30 for
  the sibling 1.2 project). There is no maintained download of this suite.
- **The port's claim of equivalence depends on it.** The oracle scripts in `../port/oracle/` load these jars under
  Java 8 and record what ADL's own classes return and log. Those recordings are the golden data every port test
  compares against, and the ledger in `../port/ledger/` is generated from these jars.
- **Preservation.** This suite defined what "SCORM 2004 4th Edition conformant" means in practice.

## What is here

| Path | What it is |
|---|---|
| `SCORM.2004.4ED.TS.v1.0.ST.exe` | ADL's Windows installer (InstallShield 12 wrapping an MSI), byte-identical to the copy inside the distributed `SCORM.2004.4ED.TS.v1.0.ST.zip` |
| `extracted/` | The installer's administrative image: every file the installer would install, unmodified, plus the MSI itself (148 files) |
| `SCORM.2004.4ED.TS.v1.0.ST.LMS.Packages.zip` | ADL's 188 LMS test content packages, as distributed (needed by the LMS Run-Time Environment test) |
| `SHA256SUMS` | SHA-256 of every file above (`sha256sum -c SHA256SUMS`) |

Inside `extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/`:

| Path | Contents |
|---|---|
| `lib/` | ADL's jars (`SCOTest`, `LMSTest`, `ContentPackageTest`, `cmidatamodel`, `adlvalidator`, `testsuiteutil`, `util`, `debug`) and the third-party jars they run on (Xerces, Saxon 8, JDOM, Jaxen, Joda-Time, Ant, xml-apis, Netscape `java40.jar`) |
| `TestSuite/` | The suite's HTML/JavaScript pages, XSL log stylesheets and ADL's readme (`CTS_Readme/`) |
| `config/adllog.properties` | Logging configuration |
| `xml/xsd/` | The schemas the Content Package test validates against |

## How `extracted/` was produced

The installer was run in InstallShield/MSI administrative mode, which unpacks files and installs nothing:

```
SCORM.2004.4ED.TS.v1.0.ST.exe /a /s /v"/qn TARGETDIR=<empty folder>"
```

Run on 2026-12-03 on Windows 11: exit code 0, 148 files. 7-Zip cannot open the installer (its payload is
compressed by InstallShield), so this is the only way to reach the files without a full install.

## License

These files are ADL's software. ADL's readme (`extracted/.../TestSuite/CTS_Readme/licenseCopyright.html`) states
the Test Suite software is licensed under Creative Commons Attribution-Noncommercial-No Derivative Works 3.0
United States, and that the product includes Apache software. The text is reproduced in `../NOTICE`. The MIT
license in `../LICENSE` does not apply to this folder. The third-party jars in `lib/` keep their own licenses.
