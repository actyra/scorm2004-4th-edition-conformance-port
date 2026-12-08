/*
 * For oracle/liveconnect-oracle.js: a JavaScript object as the plug-in hands it to Java, a JSObject. Its
 * toString() is the page's String(value), which the plug-in asks the browser for
 * (sun.plugin2.main.client.MessagePassingJSObject.toString); here the scenario gives that text. Its other
 * members are not reached by the conversions the oracle records.
 */
package portoracle;

import netscape.javascript.JSObject;

public class PageObject extends JSObject {
    private final String text;

    public PageObject(String text) {
        this.text = text;
    }

    public String toString() {
        return text;
    }

    public Object call(String methodName, Object[] args) {
        throw new UnsupportedOperationException("PageObject.call");
    }

    public Object eval(String s) {
        throw new UnsupportedOperationException("PageObject.eval");
    }

    public Object getMember(String name) {
        throw new UnsupportedOperationException("PageObject.getMember");
    }

    public void setMember(String name, Object value) {
        throw new UnsupportedOperationException("PageObject.setMember");
    }

    public void removeMember(String name) {
        throw new UnsupportedOperationException("PageObject.removeMember");
    }

    public Object getSlot(int index) {
        throw new UnsupportedOperationException("PageObject.getSlot");
    }

    public void setSlot(int index, Object value) {
        throw new UnsupportedOperationException("PageObject.setSlot");
    }
}
