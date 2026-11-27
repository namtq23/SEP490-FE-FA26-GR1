// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { guestImageCells } from './guest-xlsx-images';

const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const XDR = 'http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';

const enc = new TextEncoder();
const set = (files: Map<string, Uint8Array>, path: string, content: string) =>
  files.set(path, enc.encode(content));

function baseFiles() {
  const files = new Map<string, Uint8Array>();
  set(
    files,
    'xl/worksheets/sheet1.xml',
    `<worksheet xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheetData><row r="2"><c r="A2"/><c r="B2"/></row></sheetData><drawing r:id="rId1"/></worksheet>`,
  );
  set(
    files,
    'xl/worksheets/_rels/sheet1.xml.rels',
    `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="../drawings/drawing1.xml"/></Relationships>`,
  );
  return files;
}

describe('guestImageCells', () => {
  it('maps a twoCellAnchor drawing picture to its data row/col', () => {
    const files = baseFiles();
    set(
      files,
      'xl/drawings/drawing1.xml',
      `<xdr:wsDr xmlns:xdr="${XDR}" xmlns:a="${A}" xmlns:r="${OFFICE}"><xdr:twoCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:row>1</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="rId1"/></xdr:blipFill></xdr:pic></xdr:twoCellAnchor></xdr:wsDr>`,
    );
    set(
      files,
      'xl/drawings/_rels/drawing1.xml.rels',
      `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="../media/image1.png"/></Relationships>`,
    );
    set(files, 'xl/media/image1.png', 'binary');
    const cells = guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([0]));
    expect(cells.get('2:0')).toBe('xl/media/image1.png');
  });

  it('maps a oneCellAnchor drawing picture as well', () => {
    const files = baseFiles();
    set(
      files,
      'xl/drawings/drawing1.xml',
      `<xdr:wsDr xmlns:xdr="${XDR}" xmlns:a="${A}" xmlns:r="${OFFICE}"><xdr:oneCellAnchor><xdr:from><xdr:col>1</xdr:col><xdr:row>1</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="rId1"/></xdr:blipFill></xdr:pic></xdr:oneCellAnchor></xdr:wsDr>`,
    );
    set(
      files,
      'xl/drawings/_rels/drawing1.xml.rels',
      `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="../media/image2.png"/></Relationships>`,
    );
    set(files, 'xl/media/image2.png', 'binary');
    const cells = guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([1]));
    expect(cells.get('2:1')).toBe('xl/media/image2.png');
  });

  it('ignores drawing anchors outside the configured image columns', () => {
    const files = baseFiles();
    set(
      files,
      'xl/drawings/drawing1.xml',
      `<xdr:wsDr xmlns:xdr="${XDR}" xmlns:a="${A}" xmlns:r="${OFFICE}"><xdr:twoCellAnchor><xdr:from><xdr:col>5</xdr:col><xdr:row>1</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="rId1"/></xdr:blipFill></xdr:pic></xdr:twoCellAnchor></xdr:wsDr>`,
    );
    set(
      files,
      'xl/drawings/_rels/drawing1.xml.rels',
      `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="../media/image1.png"/></Relationships>`,
    );
    set(files, 'xl/media/image1.png', 'binary');
    const cells = guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([0]));
    expect(cells.size).toBe(0);
  });

  it('throws when two drawing anchors target the same data cell', () => {
    const files = baseFiles();
    set(
      files,
      'xl/drawings/drawing1.xml',
      `<xdr:wsDr xmlns:xdr="${XDR}" xmlns:a="${A}" xmlns:r="${OFFICE}">
        <xdr:twoCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:row>1</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="rId1"/></xdr:blipFill></xdr:pic></xdr:twoCellAnchor>
        <xdr:twoCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:row>1</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="rId2"/></xdr:blipFill></xdr:pic></xdr:twoCellAnchor>
      </xdr:wsDr>`,
    );
    set(
      files,
      'xl/drawings/_rels/drawing1.xml.rels',
      `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="../media/image1.png"/><Relationship Id="rId2" Target="../media/image2.png"/></Relationships>`,
    );
    set(files, 'xl/media/image1.png', 'binary');
    set(files, 'xl/media/image2.png', 'binary');
    expect(() => guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([0]))).toThrow(
      'mỗi ô ảnh chỉ được chứa một ảnh',
    );
  });

  it('throws when the relationship points at a media file that was not kept', () => {
    const files = baseFiles();
    set(
      files,
      'xl/drawings/drawing1.xml',
      `<xdr:wsDr xmlns:xdr="${XDR}" xmlns:a="${A}" xmlns:r="${OFFICE}"><xdr:twoCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:row>1</xdr:row></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="rId1"/></xdr:blipFill></xdr:pic></xdr:twoCellAnchor></xdr:wsDr>`,
    );
    set(
      files,
      'xl/drawings/_rels/drawing1.xml.rels',
      `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="../media/missing.png"/></Relationships>`,
    );
    expect(() => guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([0]))).toThrow(
      'không tìm thấy ảnh nhúng trong Excel',
    );
  });

  it('resolves a DISPIMG formula through xl/cellimages.xml', () => {
    const files = new Map<string, Uint8Array>();
    set(
      files,
      'xl/worksheets/sheet1.xml',
      `<worksheet xmlns="${MAIN}"><sheetData><row r="2"><c r="B2"><f>_xlfn.DISPIMG("img1","")</f></c></row></sheetData></worksheet>`,
    );
    set(
      files,
      'xl/cellimages.xml',
      `<etc:cellImages xmlns:etc="urn:cellimages" xmlns:r="${OFFICE}"><pic><cNvPr name="img1"/><blipFill><blip r:embed="rId1"/></blipFill></pic></etc:cellImages>`,
    );
    set(
      files,
      'xl/_rels/cellimages.xml.rels',
      `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="media/disp1.png"/></Relationships>`,
    );
    set(files, 'xl/media/disp1.png', 'binary');
    const cells = guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([1]));
    expect(cells.get('2:1')).toBe('xl/media/disp1.png');
  });

  it('throws for a cell using IMAGE(url) instead of an embedded picture', () => {
    const files = new Map<string, Uint8Array>();
    set(
      files,
      'xl/worksheets/sheet1.xml',
      `<worksheet xmlns="${MAIN}"><sheetData><row r="2"><c r="A2"><f>IMAGE("http://example.com/x.png")</f></c></row></sheetData></worksheet>`,
    );
    expect(() => guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([0]))).toThrow(
      'ảnh cần được nhúng trong file',
    );
  });

  it('throws when a cell declares a rich-value image (vm attribute) that cannot be resolved', () => {
    const files = new Map<string, Uint8Array>();
    set(
      files,
      'xl/worksheets/sheet1.xml',
      `<worksheet xmlns="${MAIN}"><sheetData><row r="2"><c r="A2" vm="1"/></row></sheetData></worksheet>`,
    );
    expect(() => guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([0]))).toThrow(
      'ảnh cần được nhúng trong file',
    );
  });

  it('resolves a rich-value (local image) cell through the full metadata -> richValue -> media chain', () => {
    const files = new Map<string, Uint8Array>();
    set(
      files,
      'xl/worksheets/sheet1.xml',
      `<worksheet xmlns="${MAIN}"><sheetData><row r="2"><c r="A2" vm="1"/></row></sheetData></worksheet>`,
    );
    set(
      files,
      'xl/metadata.xml',
      `<metadata xmlns="${MAIN}"><metadataTypes><metadataType name="XLRICHVALUE"/></metadataTypes><valueMetadata><bk><rc t="1" v="0"/></bk></valueMetadata><futureMetadata name="XLRICHVALUE"><bk><extLst><ext><xlrd:rvb xmlns:xlrd="urn:rvb" i="0"/></ext></extLst></bk></futureMetadata></metadata>`,
    );
    set(files, 'xl/richData/rdrichvalue.xml', `<rvData xmlns="${MAIN}"><rv s="0"><v>0</v></rv></rvData>`);
    set(
      files,
      'xl/richData/rdrichvaluestructure.xml',
      `<rvStructures xmlns="${MAIN}"><s><k n="_rvRel:LocalImageIdentifier" t="i"/></s></rvStructures>`,
    );
    set(
      files,
      'xl/richData/richValueRel.xml',
      `<richValueRels xmlns:r="${OFFICE}"><rel r:id="rId1"/></richValueRels>`,
    );
    set(
      files,
      'xl/richData/_rels/richValueRel.xml.rels',
      `<Relationships xmlns="${REL}"><Relationship Id="rId1" Target="../media/rich1.png"/></Relationships>`,
    );
    set(files, 'xl/media/rich1.png', 'binary');
    const cells = guestImageCells(files, 'xl/worksheets/sheet1.xml', new Set([0]));
    expect(cells.get('2:0')).toBe('xl/media/rich1.png');
  });
});
